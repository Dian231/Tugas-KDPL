<?php

require_once __DIR__ . '/helpers.php';
require_post_method();
$user = require_auth();
verify_csrf();

$input = json_input();
$requestedStatus = is_string($input['status'] ?? 'pending') ? trim((string)($input['status'] ?? 'pending')) : 'pending';

if ($requestedStatus === 'published' && $user['role'] !== 'admin') {
    log_security_event(
        'privilege_escalation_attempt',
        'critical',
        (int)$user['id'],
        $user['email'] ?? null,
        "User {$user['email']} mencoba menerbitkan artikel secara langsung (status='published').",
        '/api/user_submit_article.php',
        'Blocked',
        $user['name'] ?? null
    );
    create_security_alert(
        db(),
        'privilege_escalation_attempt',
        'Percobaan Eskalasi Hak Akses (Publikasi Langsung)',
        "Akun {$user['email']} mencoba memaksa status 'published' pada user_submit_article.php.",
        'critical',
        $_SERVER['REMOTE_ADDR'] ?? null,
        (int)$user['id'],
        $user['name'] ?? null
    );
    respond(403, ['error' => 'Akses ditolak. User tidak memiliki hak untuk menerbitkan artikel secara langsung; artikel harus disetujui admin.']);
}

if (!in_array($requestedStatus, ['draft', 'pending'], true)) {
    $requestedStatus = 'pending';
}

$draftId = isset($input['draft_id']) ? (int)$input['draft_id'] : 0;
$title = require_string_field($input, 'title', 'Judul artikel', 200, true);
$categoryId = isset($input['category_id']) && $input['category_id'] !== '' ? (int)$input['category_id'] : null;
$game = require_string_field($input, 'game', 'Game/Kategori', 80, false);
$thumbnail = (isset($input['thumbnail']) && is_string($input['thumbnail'])) ? trim($input['thumbnail']) : '';
$summary = require_string_field($input, 'summary', 'Ringkasan artikel', 2000, false);
if (isset($input['content']) && !is_string($input['content'])) {
    respond(422, ['error' => 'Isi artikel harus berupa teks.']);
}
$rawContent = (string)($input['content'] ?? '');

$content = sanitize_html($rawContent);
audit_prompt_injection_pattern($title . "\n" . $summary . "\n" . $content, 'user_submit_article');
if ($summary === '' && $content === '') {
    respond(400, ['error' => 'Ringkasan atau isi artikel wajib diisi.']);
}

if ($summary === '' && $content !== '') {
    $plain = trim(preg_replace('/\s+/', ' ', strip_tags($content)));
    $summary = mb_strlen($plain) > 220 ? mb_substr($plain, 0, 217) . '...' : $plain;
}
if ($content === '') {
    $content = '<p>' . htmlspecialchars($summary, ENT_QUOTES, 'UTF-8') . '</p>';
}

$thumbnail = validate_and_resolve_thumbnail($thumbnail);

$db = db();
ensure_articles_content_schema($db);

if ($categoryId !== null) {
    $cStmt = $db->prepare('SELECT id, name FROM categories WHERE id = ? LIMIT 1');
    $cStmt->execute([$categoryId]);
    $cat = $cStmt->fetch();
    if ($cat) {
        $game = $cat['name'];
    } else {
        $categoryId = null;
    }
}
if ($game === '') {
    respond(400, ['error' => 'Kategori artikel wajib dipilih.']);
}

if ($requestedStatus === 'draft') {
    if ($draftId > 0) {
        $check = $db->prepare('SELECT id, user_id FROM articles WHERE id = ? AND status = "draft" LIMIT 1');
        $check->execute([$draftId]);
        $existing = $check->fetch();
        if (!$existing || (int)$existing['user_id'] !== (int)$user['id']) {
            log_security_event(
                'idor_attempt',
                'high',
                (int)$user['id'],
                $user['email'] ?? null,
                "Percobaan IDOR: User {$user['email']} mencoba mengubah draft #$draftId milik pengguna lain atau tidak valid.",
                '/api/user_submit_article.php',
                'Blocked',
                $user['name'] ?? null
            );
            create_security_alert(
                $db,
                'idor_attempt',
                'Percobaan IDOR pada Draft Artikel',
                "User {$user['email']} mencoba mengakses/mengedit draft #$draftId bukan miliknya.",
                'high',
                $_SERVER['REMOTE_ADDR'] ?? null,
                (int)$user['id'],
                $user['name'] ?? null
            );
            respond(403, ['error' => 'Draft tidak ditemukan atau bukan milik Anda.']);
        }
        $slug = unique_article_slug($db, $title, $draftId);
        $upd = $db->prepare('UPDATE articles SET title = ?, slug = ?, game = ?, category_id = ?, summary = ?, content = ?, thumbnail = ? WHERE id = ?');
        $upd->execute([$title, $slug, $game, $categoryId, $summary, $content, $thumbnail !== '' ? $thumbnail : null, $draftId]);
        $savedId = $draftId;
    } else {
        $slug = unique_article_slug($db, $title);
        $ins = $db->prepare('INSERT INTO articles (title, slug, game, category_id, summary, content, thumbnail, user_id, author_name, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, "draft")');
        $ins->execute([$title, $slug, $game, $categoryId, $summary, $content, $thumbnail !== '' ? $thumbnail : null, $user['id'], $user['name']]);
        $savedId = (int)$db->lastInsertId();
    }

    log_activity(
        $user['id'],
        'Menyimpan draft artikel: "' . $title . '"',
        'Penulis membuat artikel',
        $title,
        'Draft artikel kategori ' . $game . ' disimpan oleh ' . $user['name'] . '.',
        'Berhasil'
    );

    respond(201, ['message' => 'Artikel berhasil disimpan sebagai draft.', 'draft_id' => $savedId]);
}

$ins = $db->prepare('INSERT INTO article_updates (article_id, title, game, summary, content, user_id, status) VALUES (NULL, ?, ?, ?, ?, ?, "pending")');
$ins->execute([$title, $game, $summary, $content, $user['id']]);
$submissionId = (int)$db->lastInsertId();

if ($draftId > 0) {
    $del = $db->prepare('DELETE FROM articles WHERE id = ? AND user_id = ? AND status = "draft"');
    $del->execute([$draftId, $user['id']]);
}

log_activity(
    $user['id'],
    'Mengirim artikel baru untuk persetujuan: "' . $title . '"',
    'Penulis mengirim artikel untuk persetujuan',
    $title,
    'Artikel baru kategori ' . $game . ' dikirim oleh ' . $user['name'] . ' untuk ditinjau admin.',
    'Menunggu Persetujuan'
);
log_security_event(
    'user_article_submit',
    'low',
    (int)$user['id'],
    $user['email'] ?? null,
    "User {$user['email']} mengirim artikel baru #$submissionId ('$title') untuk persetujuan admin.",
    '/api/user_submit_article.php',
    'Success',
    $user['name'] ?? null
);

respond(201, [
    'message' => 'Artikel berhasil dikirim dan menunggu persetujuan admin.',
    'submission_id' => $submissionId,
]);
