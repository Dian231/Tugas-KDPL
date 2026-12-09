<?php
/**
 * WikiArena (EsportWiki) Backend Entry Point & Health Check
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($method !== 'GET' && $method !== 'HEAD') {
    http_response_code(405);
    echo json_encode([
        'status' => 'error',
        'error' => 'Method not allowed.',
    ]);
    exit;
}

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$action = $_GET['action'] ?? '';
$isHealth = ($action === 'health')
    || isset($_GET['health'])
    || ($path === '/health' || $path === '/health.php');

http_response_code(200);

if ($method === 'HEAD') {
    exit;
}

if ($isHealth) {
    echo json_encode([
        'status' => 'healthy',
        'service' => 'WikiArena Backend API',
        'timestamp' => gmdate('c'),
    ]);
    exit;
}

echo json_encode([
    'status' => 'ok',
    'service' => 'WikiArena Backend API',
    'message' => 'WikiArena PHP Native backend is running.',
    'health_check' => '/index.php?action=health',
    'timestamp' => gmdate('c'),
]);
