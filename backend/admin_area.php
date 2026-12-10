<?php

require_once __DIR__ . '/helpers.php';
$u = require_role('admin');
respond(200, ['message' => 'Halo ' . $u['name'] . ', ini data khusus admin.']);
