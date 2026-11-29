<?php
require_once __DIR__ . '/helpers.php';
// Admin only: daftar artikel yang sudah diterbitkan (published) dari tabel articles
require_role('admin');

$db = db();
ensure_articles_content_schema($db);

$stmt = $db->query('
    SELECT 
        a.id,
        a.title,
        a.slug,
        COALESCE(c.name, a.game) AS game,
        a.category_id,
        a.summary,
        a.content,
        a.thumbnail,
        COALESCE(NULLIF(a.author_name, ""), u.name, "Admin") AS author,
        a.status,
        a.created_at,
        a.updated_at,
        COALESCE(a.published_at, a.created_at) AS published_at
    FROM articles a
    LEFT JOIN categories c ON a.category_id = c.id
    LEFT JOIN users u ON a.user_id = u.id
    WHERE a.status = "published"
    ORDER BY COALESCE(a.published_at, a.created_at) DESC, a.id DESC
');
$approved = $stmt->fetchAll();

respond(200, ['approved' => $approved]);
