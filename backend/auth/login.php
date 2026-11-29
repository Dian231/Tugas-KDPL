<?php
require_once __DIR__ . '/../helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405, ['error' => 'Method tidak diizinkan.']);

$in       = json_input();
$email    = trim($in['email'] ?? '');
$password = $in['password'] ?? '';
$portal   = $in['portal'] ?? '';   // 'admin' atau 'visitor' = halaman login yang dipakai

if (!in_array($portal, ['admin', 'visitor'], true)) respond(422, ['error' => 'Portal tidak valid.']);
if ($email === '' || $password === '') respond(422, ['error' => 'Email dan password wajib diisi.']);

$db = db();
ensure_analytics_schema($db);
$ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';

$stmt = $db->prepare('SELECT id, name, email, password_hash, role FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    // Log failed login
    log_login_attempt($db, null, $email, $portal, 'failed', $ip, 'Password salah atau email tidak terdaftar');
    respond(401, ['error' => 'Email atau password salah.']);
}

// Aturan utama: role akun harus cocok dengan halaman login yang dipakai.
// Akun visitor yang mencoba login lewat portal admin ditolak (dan sebaliknya).
if ($user['role'] !== $portal) {
    // Log failed login due to role mismatch
    log_login_attempt($db, (int)$user['id'], $email, $user['role'], 'failed', $ip, 'Role akun tidak sesuai portal login (' . $portal . ')');
    respond(403, ['error' => $portal === 'admin'
        ? 'Akun ini bukan admin. Akses ditolak.'
        : 'Akun admin tidak bisa masuk lewat login pengunjung.']);
}

session_regenerate_id(true);
$_SESSION['user'] = ['id' => (int)$user['id'], 'name' => $user['name'], 'email' => $user['email'], 'role' => $user['role']];

// Log successful login
log_login_attempt($db, (int)$user['id'], $email, $user['role'], 'success', $ip, 'Login berhasil melalui portal ' . $portal);

respond(200, [
    'user' => $_SESSION['user'],
    'csrf_token' => csrf_token(),
]);
