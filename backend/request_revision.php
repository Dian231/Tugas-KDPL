<?php

require_once __DIR__ . '/helpers.php';
require_post_method();
$admin = require_role('admin');
verify_csrf();

$input = json_input();
$update_id = $input['update_id'] ?? $input['id'] ?? null;
$note = sanitize_text_input((string)($input['note'] ?? $input['reason'] ?? ''), 1000);

if (!$update_id) respond(400, ['error' => 'ID artikel tidak ditemukan.']);
if (empty($note)) respond(400, ['error' => 'Catatan revisi untuk penulis wajib diisi.']);

$db = db();
ensure_articles_content_schema($db);

$stmt = $db->prepare('SELECT * FROM article_updates WHERE id = ?');
$stmt->execute([$update_id]);
$update = $stmt->fetch();
if (!$update) {
    respond(404, ['error' => 'Artikel tidak ditemukan.']);
}

$updStmt = $db->prepare('UPDATE article_updates SET status = "revision", revision_note = ?, reviewed_at = NOW() WHERE id = ?');
$updStmt->execute([$note, $update_id]);

log_activity(
    $admin['id'],
    'Meminta revisi artikel: "' . $update['title'] . '" (Catatan: ' . $note . ')',
    'Admin meminta revisi artikel',
    $update['title'],
    'Catatan koreksi untuk penulis: ' . $note,
    'Perlu Revisi'
);
log_security_event(
    'admin_revision_request',
    'low',
    (int)$admin['id'],
    $admin['email'] ?? null,
    "Admin meminta revisi untuk pengajuan #$update_id ('{$update['title']}').",
    '/api/request_revision.php',
    'Success',
    $admin['name'] ?? null
);

respond(200, ['message' => 'Catatan permintaan revisi telah berhasil dikirim ke penulis.']);
