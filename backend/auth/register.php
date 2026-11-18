<?php
require_once __DIR__ . '/../helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405, ['error' => 'Method tidak diizinkan.']);

$in       = json_input();
$name     = trim($in['name'] ?? '');
$email    = trim($in['email'] ?? '');
$password = $in['password'] ?? '';

if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) respond(422, ['error' => 'Nama atau email tidak valid.']);
if (strlen($password) < 8) respond(422, ['error' => 'Password minimal 8 karakter.']);

$check = db()->prepare('SELECT id FROM users WHERE email = ?');
$check->execute([$email]);
if ($check->fetch()) respond(409, ['error' => 'Email sudah terdaftar.']);

// Role SELALU visitor. Admin hanya dibuat lewat seed_admin.php, tidak bisa lewat form.
$stmt = db()->prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, "visitor")');
$stmt->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT)]);

respond(201, ['message' => 'Akun berhasil dibuat. Silakan login.']);
