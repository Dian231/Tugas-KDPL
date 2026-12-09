<?php
require_once __DIR__ . '/../helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405, ['error' => 'Method tidak diizinkan.']);

$in       = json_input();
$name     = sanitize_text_input((string)($in['name'] ?? ''), 120);
$email    = trim((string)($in['email'] ?? ''));
$password = $in['password'] ?? '';

if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) respond(422, ['error' => 'Nama atau email tidak valid.']);
if (strlen($password) < 8) respond(422, ['error' => 'Password minimal 8 karakter.']);

$check = db()->prepare('SELECT id FROM users WHERE email = ?');
$check->execute([$email]);
if ($check->fetch()) respond(409, ['error' => 'Email sudah terdaftar.']);

$db = db();
$stmt = $db->prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, "visitor")');
$stmt->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT)]);
$newUserId = (int)$db->lastInsertId();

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
