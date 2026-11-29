<?php
require_once __DIR__ . '/helpers.php';
// Admin only: mengambil daftar artikel (semua / berdasarkan status) atau detail satu artikel (?id=)
require_role('admin');

$db = db();
ensure_articles_content_schema($db);

$id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($id > 0) {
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
            COALESCE(NULLIF(a.author_name, ""), u.name, "Admin") AS author,
            a.author_name,
            a.status,
            a.created_at,
            a.updated_at,
            a.published_at
        FROM articles a
        LEFT JOIN categories c ON a.category_id = c.id
        LEFT JOIN users u ON a.user_id = u.id
        WHERE a.id = ?
        LIMIT 1
    ');
    $stmt->execute([$id]);
    $article = $stmt->fetch();
    if (!$article) {
        respond(404, ['error' => 'Artikel tidak ditemukan.']);
    }
    respond(200, ['article' => $article]);
}

$status = trim($_GET['status'] ?? '');
$allowedStatuses = ['draft', 'pending', 'published', 'rejected'];

$sql = '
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
        a.published_at
    FROM articles a
    LEFT JOIN categories c ON a.category_id = c.id
    LEFT JOIN users u ON a.user_id = u.id
';

$params = [];
if ($status !== '' && in_array($status, $allowedStatuses, true)) {
    $sql .= ' WHERE a.status = ?';
    $params[] = $status;
}

$sql .= ' ORDER BY COALESCE(a.updated_at, a.created_at) DESC, a.id DESC';

$stmt = $db->prepare($sql);
$stmt->execute($params);
$articles = $stmt->fetchAll();

// Real counts from database
$countsRow = $db->query("
    SELECT 
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END), 0) AS published,
        COALESCE(SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END), 0) AS draft,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) AS pending,
        COALESCE(SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END), 0) AS rejected
    FROM articles
")->fetch();

// Also include pending updates from article_updates table
$pendingUpdatesCount = (int)$db->query("SELECT COUNT(*) FROM article_updates WHERE status = 'pending'")->fetchColumn();

respond(200, [
    'articles' => $articles,
    'counts' => [
        'total' => (int)($countsRow['total'] ?? 0),
        'published' => (int)($countsRow['published'] ?? 0),
        'draft' => (int)($countsRow['draft'] ?? 0),
        'pending' => (int)($countsRow['pending'] ?? 0) + $pendingUpdatesCount,
        'rejected' => (int)($countsRow['rejected'] ?? 0),
    ]
]);
