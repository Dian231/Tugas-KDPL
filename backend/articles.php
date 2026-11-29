<?php
// Publik: hanya menampilkan artikel berstatus 'published'
require_once __DIR__ . '/helpers.php';

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

$db = db();
ensure_articles_content_schema($db);

$categoryFilter = trim($_GET['category'] ?? '');

$sql = '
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
        a.created_at,
        a.updated_at,
        COALESCE(a.published_at, a.created_at) AS published_at
    FROM articles a
    LEFT JOIN categories c ON a.category_id = c.id
    LEFT JOIN users u ON a.user_id = u.id
    WHERE a.status = "published"
';

$params = [];
if ($categoryFilter !== '') {
    $sql .= ' AND (c.slug = ? OR c.name = ? OR a.game = ?)';
    $params = [$categoryFilter, $categoryFilter, $categoryFilter];
}

$sql .= ' ORDER BY COALESCE(a.published_at, a.created_at) DESC, a.id DESC';

$stmt = $db->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

respond(200, ['articles' => $rows]);
