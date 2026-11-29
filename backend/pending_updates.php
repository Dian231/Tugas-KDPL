<?php
// Return pending article updates for admin review
require_once __DIR__ . '/helpers.php';
$admin = require_role('admin');
$db = db();
$stmt = $db->query('SELECT au.id, au.article_id, au.title, au.game, au.summary, u.email AS user_email FROM article_updates au JOIN users u ON au.user_id = u.id WHERE au.status = "pending"');
$updates = $stmt->fetchAll();
respond(200, ['updates' => $updates]);
?>