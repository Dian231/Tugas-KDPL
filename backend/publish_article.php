<?php

require_once __DIR__ . '/helpers.php';
require_post_method();
$admin = require_role('admin');
verify_csrf();

$input = json_input();
$id = isset($input['id']) ? (int)$input['id'] : 0;
if ($id <= 0) {
    respond(400, ['error' => 'ID artikel tidak valid.']);
}

$db = db();
ensure_articles_content_schema($db);

$stmt = $db->prepare('SELECT id, title, game, status, published_at FROM articles WHERE id = ? LIMIT 1');
$stmt->execute([$id]);
$article = $stmt->fetch();
if (!$article) {
    respond(404, ['error' => 'Artikel tidak ditemukan.']);
}

$publishedAt = !empty($article['published_at']) ? $article['published_at'] : date('Y-m-d H:i:s');
$upd = $db->prepare('UPDATE articles SET status = "published", published_at = ? WHERE id = ?');
$upd->execute([$publishedAt, $id]);

log_activity(
    $admin['id'],
    'Menerbitkan artikel: "' . $article['title'] . '"',
    'Admin menerbitkan artikel',
    $article['title'],
    'Artikel kategori ' . $article['game'] . ' dipublikasikan ke halaman utama.',
    'Berhasil'
);
log_security_event(
    'admin_article_publish',
    'low',
    (int)$admin['id'],
    $admin['email'] ?? null,
    "Admin menerbitkan artikel #$id ('{$article['title']}').",
    '/api/publish_article.php',
    'Success',
    $admin['name'] ?? null
);

respond(200, [
    'message' => 'Artikel berhasil diterbitkan dan tampil di halaman utama.',
    'article_id' => $id,
    'published_at' => $publishedAt,
]);
