<?php

require_once __DIR__ . '/helpers.php';
require_post_method();

$in = json_input();
$pageUrl = trim($in['page_url'] ?? $_SERVER['REQUEST_URI'] ?? '/');
$pageTitle = trim($in['page_title'] ?? 'Halaman EsportWiki');

$parsed = parse_url($pageUrl, PHP_URL_PATH);
if ($parsed) $pageUrl = $parsed;

$ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
$ua = $_SERVER['HTTP_USER_AGENT'] ?? 'Unknown';
$visitorId = hash('sha256', date('Y-m-d') . '_' . $ip . '_' . $ua);

$user = current_user();
$userId = $user['id'] ?? null;
$userRole = $user['role'] ?? 'guest';

$db = db();
ensure_analytics_schema($db);

try {

    $checkStmt = $db->prepare('SELECT id FROM page_views WHERE visitor_id = ? AND page_url = ? AND created_at >= NOW() - INTERVAL 5 SECOND LIMIT 1');
    $checkStmt->execute([$visitorId, $pageUrl]);
    if (!$checkStmt->fetch()) {
        $stmt = $db->prepare('INSERT INTO page_views (visitor_id, page_url, page_title, user_id, user_role) VALUES (?, ?, ?, ?, ?)');
        $stmt->execute([$visitorId, $pageUrl, $pageTitle, $userId, $userRole]);
    }
} catch (Exception $e) {

}

respond(200, ['status' => 'recorded']);
