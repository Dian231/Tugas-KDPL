<?php

require_once __DIR__ . '/esports_sync.php';

$db = db();
ensure_esports_schema($db);

$ttl = (($_GET['status'] ?? '') === 'live') ? 30 : 60;
sync_esports_matches($db, false, $ttl);

$status = trim((string)($_GET['status'] ?? ''));
$game   = trim((string)($_GET['game'] ?? ''));

$where  = ['1=1'];
$params = [];

if (in_array($status, ['upcoming', 'live', 'completed'], true)) {
    $where[]  = 'status = ?';
    $params[] = $status;
}

if ($game !== '' && strtoupper($game) !== 'ALL') {
    $where[]  = 'game = ?';
    $params[] = $game;
}

$whereSQL = implode(' AND ', $where);
if ($status === 'completed') {
    $order = 'match_time DESC';
} elseif ($status === 'live' || $status === 'upcoming') {
    $order = 'match_time ASC';
} else {
    $order = "FIELD(status, 'live', 'upcoming', 'completed'), CASE WHEN status = 'completed' THEN -UNIX_TIMESTAMP(match_time) ELSE UNIX_TIMESTAMP(match_time) END ASC";
}

$stmt = $db->prepare("
    SELECT id, tournament_name, game, team_a, team_a_logo, team_b, team_b_logo,
           score_a, score_b, winner, best_of, stream_url, match_time, status, last_synced_at
    FROM matches
    WHERE $whereSQL
    ORDER BY $order
    LIMIT 60
");
$stmt->execute($params);
$matches = $stmt->fetchAll();

$metaStmt = $db->prepare('SELECT last_synced_at, last_status FROM esports_sync_state WHERE sync_key = "matches" LIMIT 1');
$metaStmt->execute();
$syncMeta = $metaStmt->fetch() ?: null;

respond(200, [
    'matches'   => $matches,
    'sync_meta' => $syncMeta,
]);
