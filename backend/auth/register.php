<?php
require_once __DIR__ . '/../helpers.php';

require_post_method();

$in          = json_input();
$name        = require_string_field($in, 'name', 'Nama', 120, true);
$rawEmail    = $in['email'] ?? '';
$password    = $in['password'] ?? '';

if (!is_string($rawEmail) || !is_string($password)) {
    respond(422, ['error' => 'Format input registrasi tidak valid.']);
}

$email = strtolower(trim($rawEmail));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, ['error' => 'Format email tidak valid.']);
}

$passLen = strlen($password);
if ($passLen < 8 || $passLen > 72) {
    respond(422, ['error' => 'Password harus terdiri dari 8 hingga 72 karakter.']);
}
if (!preg_match('/[a-zA-Z]/', $password) || !preg_match('/[0-9]/', $password)) {
    respond(422, ['error' => 'Password harus mengandung kombinasi huruf dan angka.']);
}

$db = db();
$check = $db->prepare('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1');
$check->execute([$email]);
if ($check->fetch()) {
    respond(409, ['error' => 'Email sudah terdaftar.']);
}

// Role selalu ditetapkan server sebagai 'visitor' (abaikan field role dari klien)
$stmt = $db->prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, "visitor")');
$stmt->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT)]);
$newUserId = (int)$db->lastInsertId();

log_activity(
    $newUserId,
    'Registrasi akun baru sebagai visitor',
    'Registrasi Pengguna',
    '-',
    "Akun baru terdaftar dengan email $email.",
    'Berhasil'
);
log_security_event(
    'account_registered',
    'low',
    $newUserId,
    $email,
    "Registrasi akun baru berhasil untuk $name ($email) dengan role visitor.",
    '/api/auth/register.php',
    'Success',
    $name
);

respond(201, ['message' => 'Akun berhasil dibuat. Silakan login.']);
