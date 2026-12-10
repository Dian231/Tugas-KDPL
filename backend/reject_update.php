<?php

require_once __DIR__ . '/helpers.php';
require_post_method();
$admin = require_role('admin');
verify_csrf();

$input = json_input();
$update_id = $input['update_id'] ?? $input['id'] ?? null;
$reason = sanitize_text_input((string)($input['reason'] ?? $input['note'] ?? ''), 1000);

if (!$update_id) respond(400, ['error' => 'ID artikel tidak ditemukan.']);
if (empty($reason)) respond(400, ['error' => 'Alasan penolakan wajib diisi.']);

$db = db();
ensure_articles_content_schema($db);

$stmt = $db->prepare('SELECT * FROM article_updates WHERE id = ? AND status IN ("pending", "revision")');
$stmt->execute([$update_id]);
$update = $stmt->fetch();
if (!$update) {
    respond(404, ['error' => 'Artikel tidak ditemukan atau sudah diproses.']);
}

$statStmt = $db->prepare('UPDATE article_updates SET status = "rejected", rejection_reason = ?, reviewed_at = NOW() WHERE id = ?');
$statStmt->execute([$reason, $update_id]);

log_activity(
    $admin['id'],
    'Menolak artikel: "' . $update['title'] . '" (Alasan: ' . $reason . ')',
    'Admin menolak artikel',
    $update['title'],
    'Alasan penolakan: ' . $reason,
    'Ditolak'
);
log_security_event(
    'admin_article_reject',
    'low',
    (int)$admin['id'],
    $admin['email'] ?? null,
    "Admin menolak pengajuan #$update_id ('{$update['title']}').",
    '/api/reject_update.php',
    'Success',
    $admin['name'] ?? null
);

respond(200, ['message' => 'Artikel berhasil ditolak.']);
