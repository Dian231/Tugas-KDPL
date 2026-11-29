<?php
require_once __DIR__ . '/helpers.php';
// Only admin can view pending drafts
require_role('admin');
$db = db();
ensure_articles_content_schema($db);

// Fetch pending articles
$stmt = $db->prepare('SELECT au.id, au.article_id, au.title, au.game, au.summary, au.content, au.created_at, au.status, u.name as author, u.email as author_email 
    FROM article_updates au 
    JOIN users u ON au.user_id = u.id 
    WHERE au.status = ? 
    ORDER BY au.created_at DESC');
$stmt->execute(['pending']);
$drafts = $stmt->fetchAll();

// Also count approved, pending, and rejected for stats
$statStmt = $db->query("SELECT 
    COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) as total_pending,
    COALESCE(SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END), 0) as total_approved,
    COALESCE(SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END), 0) as total_rejected
FROM article_updates");
$stats = $statStmt->fetch();

respond(200, [
    'drafts' => $drafts,
    'stats' => [
        'pending' => (int)($stats['total_pending'] ?? count($drafts)),
        'approved' => (int)($stats['total_approved'] ?? 0),
        'rejected' => (int)($stats['total_rejected'] ?? 0),
    ]
]);
