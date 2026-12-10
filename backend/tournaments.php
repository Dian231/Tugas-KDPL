<?php

require_once __DIR__ . '/esports_sync.php';

$db = db();
ensure_esports_schema($db);

sync_esports_tournaments($db, false, 600);

$status = trim((string)($_GET['status'] ?? ''));
$game   = trim((string)($_GET['game'] ?? ''));

$where  = ['1=1'];
$params = [];

if (in_array($status, ['upcoming', 'running', 'completed'], true)) {
    $where[]  = 'status = ?';
    $params[] = $status;
}

if ($game !== '' && strtoupper($game) !== 'ALL') {
    $where[]  = 'game = ?';
    $params[] = $game;
}

$whereSQL = implode(' AND ', $where);
$order    = ($status === 'completed') ? 'end_at DESC, begin_at DESC' : 'begin_at ASC, id DESC';

$stmt = $db->prepare("
    SELECT id, name, slug, game, tier, region, prize_pool, logo_url, begin_at, end_at, status, updated_at
    FROM tournaments
    WHERE $whereSQL
    ORDER BY $order
    LIMIT 60
");
$stmt->execute($params);
$tournaments = $stmt->fetchAll();

$metaStmt = $db->prepare('SELECT last_synced_at, last_status FROM esports_sync_state WHERE sync_key = "tournaments" LIMIT 1');
$metaStmt->execute();
$syncMeta = $metaStmt->fetch() ?: null;

respond(200, [
    'tournaments' => $tournaments,
    'sync_meta'   => $syncMeta,
]);
