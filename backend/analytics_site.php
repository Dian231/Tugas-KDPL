<?php
require_once __DIR__ . '/helpers.php';
require_role('admin');

$db = db();
ensure_analytics_schema($db);
ensure_articles_content_schema($db);
ensure_security_schema($db);

// --- Site-wide stats cards ---
$totalVisits    = (int)$db->query("SELECT COUNT(*) FROM page_views")->fetchColumn();
$uniqueVisitors = (int)$db->query("SELECT COUNT(DISTINCT visitor_id) FROM page_views")->fetchColumn();
$totalArticles  = (int)$db->query("SELECT COUNT(*) FROM articles")->fetchColumn();
$published      = (int)$db->query("SELECT COUNT(*) FROM articles WHERE status='published'")->fetchColumn();
$pending        = (int)$db->query("SELECT COUNT(*) FROM articles WHERE status='pending'")->fetchColumn();
$totalUsers     = (int)$db->query("SELECT COUNT(*) FROM users")->fetchColumn();
$activeContrib  = (int)$db->query("SELECT COUNT(DISTINCT user_id) FROM articles WHERE user_id IS NOT NULL AND status IN ('pending','published')")->fetchColumn();

// --- Top articles by views (from page_views matching /article/ URLs) ---
$topArticlesStmt = $db->query("
    SELECT
        a.id,
        a.title,
        a.slug,
        a.status,
        a.game,
        COALESCE(a.author_name, u.name, 'Admin') AS author,
        COUNT(pv.id) AS view_count
    FROM articles a
    LEFT JOIN page_views pv ON pv.page_url LIKE CONCAT('/article/', a.slug, '%')
    LEFT JOIN users u ON u.id = a.user_id
    WHERE a.status = 'published'
    GROUP BY a.id
    ORDER BY view_count DESC
    LIMIT 10
");
$topArticles = $topArticlesStmt->fetchAll();

// --- Articles by category ---
$byCategory = $db->query("
    SELECT COALESCE(c.name, a.game, 'Lainnya') AS category, COUNT(*) AS total
    FROM articles a
    LEFT JOIN categories c ON c.id = a.category_id
    WHERE a.status = 'published'
    GROUP BY category
    ORDER BY total DESC
")->fetchAll();

// --- Articles by status ---
$byStatus = $db->query("
    SELECT status, COUNT(*) AS total FROM articles GROUP BY status ORDER BY total DESC
")->fetchAll();

// --- Recent articles ---
$recentArticles = $db->query("
    SELECT a.id, a.title, a.status, a.game,
           COALESCE(a.author_name, u.name, 'Admin') AS author,
           COALESCE(a.published_at, a.created_at) AS date_ref
    FROM articles a
    LEFT JOIN users u ON u.id = a.user_id
    ORDER BY date_ref DESC
    LIMIT 10
")->fetchAll();

// --- Top contributors (users with most articles submitted) ---
$topContribs = $db->query("
    SELECT u.id, u.name, u.email,
           COUNT(a.id) AS articles_submitted,
           SUM(CASE WHEN a.status='published' THEN 1 ELSE 0 END) AS articles_published
    FROM users u
    INNER JOIN articles a ON a.user_id = u.id
    GROUP BY u.id
    ORDER BY articles_submitted DESC
    LIMIT 10
")->fetchAll();

// --- User stats ---
$newUsers30 = (int)$db->query("SELECT COUNT(*) FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)")->fetchColumn();
$activeUsers = (int)$db->query("
    SELECT COUNT(DISTINCT user_id) FROM login_logs WHERE status='success' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
")->fetchColumn();

respond(200, [
    'site_stats' => [
        'total_visits'       => $totalVisits,
        'unique_visitors'    => $uniqueVisitors,
        'total_articles'     => $totalArticles,
        'published_articles' => $published,
        'pending_articles'   => $pending,
        'total_users'        => $totalUsers,
        'active_contributors'=> $activeContrib,
    ],
    'user_stats' => [
        'total_users'     => $totalUsers,
        'active_users_30d'=> $activeUsers,
        'new_users_30d'   => $newUsers30,
    ],
    'top_articles'    => $topArticles,
    'by_category'     => $byCategory,
    'by_status'       => $byStatus,
    'recent_articles' => $recentArticles,
    'top_contributors'=> $topContribs,
]);
