<?php
require_once __DIR__ . '/../helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405, ['error' => 'Method tidak diizinkan.']);

$in       = json_input();
$email    = trim($in['email'] ?? '');
$password = $in['password'] ?? '';
$portal   = $in['portal'] ?? '';   // 'admin' atau 'visitor' = halaman login yang dipakai

if (!in_array($portal, ['admin', 'visitor'], true)) respond(422, ['error' => 'Portal tidak valid.']);
if ($email === '' || $password === '') respond(422, ['error' => 'Email dan password wajib diisi.']);

$stmt = db()->prepare('SELECT id, name, email, password_hash, role FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    respond(401, ['error' => 'Email atau password salah.']);
}

// Aturan utama: role akun harus cocok dengan halaman login yang dipakai.
// Akun visitor yang mencoba login lewat portal admin ditolak (dan sebaliknya).
if ($user['role'] !== $portal) {
    respond(403, ['error' => $portal === 'admin'
        ? 'Akun ini bukan admin. Akses ditolak.'
        : 'Akun admin tidak bisa masuk lewat login pengunjung.']);
}

session_regenerate_id(true);
$_SESSION['user'] = ['id' => (int)$user['id'], 'name' => $user['name'], 'email' => $user['email'], 'role' => $user['role']];

respond(200, ['user' => $_SESSION['user']]);
