<?php

require_once __DIR__ . '/helpers.php';
require_post_method();
$current = require_auth();
verify_csrf();

$input = json_input();
$article_id = isset($input['article_id']) ? (int)$input['article_id'] : 0;
$title = require_string_field($input, 'title', 'Judul artikel', 200, true);
$game = require_string_field($input, 'game', 'Game/Kategori', 80, true);
$summary = require_string_field($input, 'summary', 'Ringkasan artikel', 2000, false);
if (isset($input['content']) && !is_string($input['content'])) {
    respond(422, ['error' => 'Isi artikel harus berupa teks.']);
}
$rawContent = (string)($input['content'] ?? '');
$statusRequested = is_string($input['status'] ?? 'pending') ? trim((string)($input['status'] ?? 'pending')) : 'pending';

if ($statusRequested === 'published' && ($current['role'] ?? '') !== 'admin') {
    log_security_event(
        'privilege_escalation_attempt',
        'critical',
        (int)$current['id'],
        $current['email'] ?? null,
        "User {$current['email']} mencoba menerbitkan revisi artikel #$article_id secara langsung.",
        '/api/submit_update.php',
        'Blocked',
        $current['name'] ?? null
    );
    create_security_alert(
        db(),
        'privilege_escalation_attempt',
        'Percobaan Eskalasi Hak Akses pada Revisi Artikel',
        "Akun {$current['email']} mencoba memaksa status 'published' pada submit_update.php.",
        'critical',
        $_SERVER['REMOTE_ADDR'] ?? null,
        (int)$current['id'],
        $current['name'] ?? null
    );
    respond(403, ['error' => 'Akses ditolak. User tidak dapat menerbitkan revisi secara langsung.']);
}

if ($article_id <= 0 || $title === '' || $game === '') {
    respond(400, ['error' => 'ID artikel, judul, dan kategori wajib diisi.']);
}

$content = sanitize_html($rawContent);
audit_prompt_injection_pattern($title . "\n" . $summary . "\n" . $content, 'submit_update');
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

$db = db();
ensure_articles_content_schema($db);

$stmt = $db->prepare('SELECT id, title FROM articles WHERE id = ? AND status = "published" LIMIT 1');
$stmt->execute([$article_id]);
$row = $stmt->fetch();
if (!$row) {
    respond(404, ['error' => 'Artikel target tidak ditemukan atau belum diterbitkan.']);
}

$ins = $db->prepare('INSERT INTO article_updates (article_id, title, game, summary, content, user_id, status) VALUES (?, ?, ?, ?, ?, ?, "pending")');
$ins->execute([$article_id, $title, $game, $summary, $content, $current['id']]);
$submissionId = (int)$db->lastInsertId();

log_activity(
    $current['id'],
    'Mengirim revisi artikel untuk persetujuan: "' . $title . '"',
    'Penulis mengirim artikel untuk persetujuan',
    $title,
    'Usulan revisi artikel #' . $article_id . ' (' . $game . ') oleh ' . $current['name'] . ' menunggu persetujuan admin.',
    'Menunggu Persetujuan'
);
log_security_event(
    'user_revision_submit',
    'low',
    (int)$current['id'],
    $current['email'] ?? null,
    "User {$current['email']} mengajukan revisi #$submissionId untuk artikel #$article_id ('$title').",
    '/api/submit_update.php',
    'Success',
    $current['name'] ?? null
);

respond(201, [
    'message' => 'Usulan revisi terkirim dan menunggu persetujuan admin.',
    'submission_id' => $submissionId,
]);
