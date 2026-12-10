<?php

require_once __DIR__ . '/esports_sync.php';

$db = db();
ensure_esports_schema($db);

$isCli = (PHP_SAPI === 'cli');
$syncSecret = trim((string)(read_backend_env('ESPORTS_SYNC_SECRET') ?? ''));
$headerSecret = trim((string)($_SERVER['HTTP_X_SYNC_SECRET'] ?? ''));
$hasValidSecret = ($syncSecret !== '' && $headerSecret !== '' && hash_equals($syncSecret, $headerSecret));

if (!$isCli && !$hasValidSecret) {
    $admin = require_role('admin');
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
        $states = $db->query('SELECT * FROM esports_sync_state ORDER BY sync_key ASC')->fetchAll();
        $logs = $db->query('SELECT * FROM esports_sync_logs ORDER BY created_at DESC LIMIT 30')->fetchAll();
        respond(200, [
            'configured' => pandascore_api_key() !== null,
            'states'     => $states,
            'logs'       => $logs,
        ]);
    }
    require_post_method();
    verify_csrf();
} elseif (!$isCli) {
    require_post_method();
}

$matchRes = sync_esports_matches($db, true, 0);
$tournRes = sync_esports_tournaments($db, false, 600);

$payload = [
    'status'      => 'ok',
    'matches'     => $matchRes,
    'tournaments' => $tournRes,
    'timestamp'   => gmdate('c'),
];

if ($isCli) {
    echo json_encode($payload, JSON_PRETTY_PRINT) . PHP_EOL;
    exit(0);
}

respond(200, $payload);
