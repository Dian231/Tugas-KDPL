<?php

require_once __DIR__ . '/helpers.php';

$db = db();
ensure_esports_schema($db);

$status = trim($_GET['status'] ?? '');
$game   = trim($_GET['game'] ?? '');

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
$order    = ($status === 'completed') ? 'match_time DESC' : 'match_time ASC';

$stmt = $db->prepare("
    SELECT id, tournament_name, game, team_a, team_a_logo, team_b, team_b_logo,
           score_a, score_b, winner, match_time, status
    FROM matches
    WHERE $whereSQL
    ORDER BY $order
    LIMIT 50
");
$stmt->execute($params);
$matches = $stmt->fetchAll();

respond(200, ['matches' => $matches]);
