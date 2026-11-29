<?php
// Return articles milik user yang sedang login
require_once __DIR__ . '/helpers.php';
$current = current_user();
if (!$current) respond(401, ['error' => 'Belum login.']);
$db = db();
$stmt = $db->prepare('SELECT id, title, game, summary, created_at FROM articles WHERE user_id = ?');
$stmt->execute([$current['id']]);
$articles = $stmt->fetchAll();
respond(200, ['articles' => $articles]);
?>