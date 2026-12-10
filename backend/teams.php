<?php

require_once __DIR__ . '/helpers.php';

$db = db();
ensure_esports_schema($db);

$game = trim($_GET['game'] ?? '');

$where  = ['1=1'];
$params = [];

if ($game !== '' && strtoupper($game) !== 'ALL') {
    $where[]  = 'game = ?';
    $params[] = $game;
}

$whereSQL = implode(' AND ', $where);

$stmt = $db->prepare("
    SELECT id, name, short_name, game, region, logo_url, ranking_points, wins, losses
    FROM teams
    WHERE $whereSQL
    ORDER BY ranking_points DESC, wins DESC, name ASC
    LIMIT 50
");
$stmt->execute($params);
$teams = $stmt->fetchAll();

respond(200, ['teams' => $teams]);
