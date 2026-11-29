<?php
// Delete an article owned by the current user or by admin
require_once __DIR__ . '/helpers.php';
$current = current_user();
if (!$current) respond(401, ['error' => 'Belum login.']);
verify_csrf();

$input = json_input();
$article_id = $input['article_id'] ?? $input['id'] ?? null;
if (!$article_id) respond(400, ['error' => 'ID artikel wajib disertakan.']);

$db = db();
$stmt = $db->prepare('SELECT id, user_id, title, game FROM articles WHERE id = ?');
$stmt->execute([$article_id]);
$row = $stmt->fetch();
if (!$row) respond(404, ['error' => 'Artikel tidak ditemukan.']);

if ($row['user_id'] != $current['id'] && ($current['role'] ?? '') !== 'admin') {
    respond(403, ['error' => 'Tidak memiliki hak akses untuk menghapus artikel ini.']);
}

$articleTitle = $row['title'];
$game = $row['game'];

$del = $db->prepare('DELETE FROM articles WHERE id = ?');
$del->execute([$article_id]);

// Audit Trail Log - Historical record preserved
log_activity(
    $current['id'],
    'Menghapus artikel: "' . $articleTitle . '"',
    'Admin menghapus artikel',
    $articleTitle,
    'Artikel dengan ID #' . $article_id . ' (' . $game . ') telah dihapus permanen dari sistem.',
    'Berhasil'
);

respond(200, ['message' => 'Artikel berhasil dihapus.']);
