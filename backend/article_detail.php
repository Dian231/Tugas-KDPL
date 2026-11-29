<?php

require_once __DIR__ . '/helpers.php';

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

$slug = trim($_GET['slug'] ?? '');
$id = isset($_GET['id']) ? (int)$_GET['id'] : 0;

if ($slug === '' && $id <= 0) {
    respond(400, ['error' => 'Parameter slug atau id wajib disertakan.']);
}

$db = db();
ensure_articles_content_schema($db);

if ($slug !== '') {
    $stmt = $db->prepare('
        SELECT
            a.id,
            a.title,
            a.slug,
            COALESCE(c.name, a.game) AS game,
            a.category_id,
            a.summary,
            a.summary AS excerpt,
            a.content,
            a.thumbnail,
            COALESCE(NULLIF(a.author_name, ""), u.name, "Tim EsportWiki") AS author,
            a.status,
            COALESCE(a.edit_count, 0) AS edit_count,
            a.created_at,
            a.updated_at,
            COALESCE(a.published_at, a.created_at) AS published_at
        FROM articles a
        LEFT JOIN categories c ON a.category_id = c.id
        LEFT JOIN users u ON a.user_id = u.id
        WHERE a.slug = ? AND a.status = "published"
        LIMIT 1
    ');
    $stmt->execute([$slug]);
} else {
    $stmt = $db->prepare('
        SELECT
            a.id,
            a.title,
            a.slug,
            COALESCE(c.name, a.game) AS game,
            a.category_id,
            a.summary,
            a.summary AS excerpt,
            a.content,
            a.thumbnail,
            COALESCE(NULLIF(a.author_name, ""), u.name, "Tim EsportWiki") AS author,
            a.status,
            COALESCE(a.edit_count, 0) AS edit_count,
            a.created_at,
            a.updated_at,
            COALESCE(a.published_at, a.created_at) AS published_at
        FROM articles a
        LEFT JOIN categories c ON a.category_id = c.id
        LEFT JOIN users u ON a.user_id = u.id
        WHERE a.id = ? AND a.status = "published"
        LIMIT 1
    ');
    $stmt->execute([$id]);
}

$article = $stmt->fetch();
if (!$article) {
    respond(404, ['error' => 'Artikel tidak ditemukan atau belum diterbitkan.']);
}

respond(200, ['article' => $article]);
