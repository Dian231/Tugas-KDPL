<?php
// Publik: siapa pun boleh membaca artikel tanpa login.
require_once __DIR__ . '/helpers.php';

$rows = db()->query('SELECT id, title, game, summary, created_at FROM articles ORDER BY created_at DESC')->fetchAll();
respond(200, ['articles' => $rows]);
