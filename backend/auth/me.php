<?php
require_once __DIR__ . '/../helpers.php';
respond(200, ['user' => current_user()]);
