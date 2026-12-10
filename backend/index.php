<?php
/**
 * WikiArena (EsportWiki) Backend Entry Point & Health Check
 */

header_remove('X-Powered-By');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
header('Permissions-Policy: geolocation=(), microphone=(), camera=()');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Vary: Origin');

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443)
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
if ($isHttps) {
    header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
}

// Secure CORS allowlist (no wildcard '*')
$allowedOrigins = [
    'https://wikiarena-ten.vercel.app',
    'http://localhost:5173',
];

$envOrigin = getenv('FRONTEND_ORIGIN');
if (is_string($envOrigin)) {
    $envOrigin = trim($envOrigin);
    if ($envOrigin !== '' && $envOrigin !== '*' && !in_array($envOrigin, $allowedOrigins, true)) {
        $allowedOrigins[] = $envOrigin;
    }
}

$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($requestOrigin !== '' && in_array($requestOrigin, $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $requestOrigin);
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, HEAD, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
    header('Access-Control-Max-Age: 86400');
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

if ($method === 'OPTIONS') {
    header('Allow: GET, HEAD, OPTIONS');
    http_response_code(204);
    exit;
}

if ($method !== 'GET' && $method !== 'HEAD') {
    header('Allow: GET, HEAD, OPTIONS');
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
        'status' => 'ok',
        'service' => 'WikiArena Backend API',
        'checks' => [
            'php' => 'ok',
        ],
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
