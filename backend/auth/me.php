<?php
require_once __DIR__ . '/../helpers.php';
$user = current_user();
respond(200, [
    'user'       => $user,
    'tab_id'     => $user ? current_tab_id() : null,
    'csrf_token' => $user ? csrf_token() : null,
]);
