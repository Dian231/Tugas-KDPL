<?php
// User/Contributor: simpan draft atau kirim artikel baru untuk persetujuan admin.
// User TIDAK BOLEH menerbitkan artikel secara langsung (status 'published' ditolak 403).
require_once __DIR__ . '/helpers.php';
$user = require_auth();
verify_csrf();

$input = json_input();
$requestedStatus = trim($input['status'] ?? 'pending');

// Strict RBAC: user non-admin dilarang keras menerbitkan langsung
if ($requestedStatus === 'published' && $user['role'] !== 'admin') {
    respond(403, ['error' => 'Akses ditolak. User tidak memiliki hak untuk menerbitkan artikel secara langsung; artikel harus disetujui admin.']);
}

if (!in_array($requestedStatus, ['draft', 'pending'], true)) {
    $requestedStatus = 'pending';
}

$draftId = isset($input['draft_id']) ? (int)$input['draft_id'] : 0;
$title = trim($input['title'] ?? '');
$categoryId = isset($input['category_id']) && $input['category_id'] !== '' ? (int)$input['category_id'] : null;
$game = trim($input['game'] ?? '');
$thumbnail = trim($input['thumbnail'] ?? '');
$summary = trim($input['summary'] ?? '');
$rawContent = (string)($input['content'] ?? '');

if ($title === '') {
    respond(400, ['error' => 'Judul artikel wajib diisi.']);
}

$content = sanitize_html($rawContent);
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

if ($thumbnail !== '' && !preg_match('#^(https?://|/api/uploads/|uploads/)#i', $thumbnail)) {
    respond(400, ['error' => 'URL thumbnail tidak valid.']);
}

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

// Submit for admin approval -> goes to article_updates as 'pending'
$ins = $db->prepare('INSERT INTO article_updates (article_id, title, game, summary, content, user_id, status) VALUES (NULL, ?, ?, ?, ?, ?, "pending")');
$ins->execute([$title, $game, $summary, $content, $user['id']]);
$submissionId = (int)$db->lastInsertId();

// If converted from an existing draft, remove the draft row so it's now in pending queue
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

respond(201, [
    'message' => 'Artikel berhasil dikirim dan menunggu persetujuan admin.',
    'submission_id' => $submissionId,
]);
