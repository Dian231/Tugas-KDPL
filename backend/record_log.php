<?php

require_once __DIR__ . '/helpers.php';
require_post_method();
$current = require_auth();
verify_csrf();

$input = json_input();
$title = require_string_field($input, 'article_title', 'Judul artikel', 255, false);
if ($title === '') {
    $title = '-';
}
$details = require_string_field($input, 'details', 'Detail aktivitas', 1000, false);
$action = require_string_field($input, 'action', 'Aksi', 255, false);

// Kunci jenis aktivitas klien agar user tidak dapat memalsukan log administratif
$lockedType = 'Aktivitas Klien';
$lockedStatus = 'Berhasil';
if ($action === '') {
    $action = $lockedType . ($title !== '-' ? ': "' . $title . '"' : '');
}
if ($details === '') {
    $details = $action;
}

log_activity((int)$current['id'], $action, $lockedType, $title, $details, $lockedStatus);

respond(201, ['message' => 'Aktivitas berhasil dicatat.']);
