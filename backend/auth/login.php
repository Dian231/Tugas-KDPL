<?php
require_once __DIR__ . '/../helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405, ['error' => 'Method tidak diizinkan.']);

$in       = json_input();
$email    = trim($in['email'] ?? '');
$password = $in['password'] ?? '';
$portal   = $in['portal'] ?? '';

if (!in_array($portal, ['admin', 'visitor'], true)) respond(422, ['error' => 'Portal tidak valid.']);
if ($email === '' || $password === '') respond(422, ['error' => 'Email dan password wajib diisi.']);

$db = db();
ensure_analytics_schema($db);
ensure_security_schema($db);
$ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';

$blocked = is_ip_blocked($db, $ip);
if ($blocked) {
    log_security_event(
        'blocked_login_attempt',
        'critical',
        null,
        $email,
        "Percobaan login dari IP terblokir ($ip) pada portal $portal ditolak.",
        '/api/auth/login.php',
        'Blocked',
        $email
    );
    respond(429, ['error' => 'Terlalu banyak percobaan login gagal. Akses diblokir sementara hingga ' . $blocked['blocked_until'] . '.']);
}

$stmt = $db->prepare('SELECT id, name, email, password_hash, role FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user) {
    log_login_attempt($db, null, $email, $portal, 'failed', $ip, 'Akun tidak terdaftar');
    log_security_event(
        'login_unregistered_account',
        'low',
        null,
        $email,
        "Percobaan login menggunakan akun yang tidak terdaftar ($email) pada portal $portal.",
        '/api/auth/login.php',
        'Failed',
        $email
    );
    evaluate_login_threats($db, $ip, $email, null);
    respond(401, ['error' => 'Email atau password salah.']);
}

if (!password_verify($password, $user['password_hash'])) {
    log_login_attempt($db, (int)$user['id'], $email, $portal, 'failed', $ip, 'Password salah');
    log_security_event(
        'failed_login',
        'low',
        (int)$user['id'],
        $email,
        "Percobaan login gagal (password salah) untuk akun {$user['email']} pada portal $portal.",
        '/api/auth/login.php',
        'Failed',
        $user['name']
    );
    evaluate_login_threats($db, $ip, $email, (int)$user['id']);
    respond(401, ['error' => 'Email atau password salah.']);
}

if ($user['role'] !== $portal) {
    log_login_attempt($db, (int)$user['id'], $email, $user['role'], 'failed', $ip, 'Role akun tidak sesuai portal login (' . $portal . ')');
    log_security_event(
        'privilege_escalation_attempt',
        'critical',
        (int)$user['id'],
        $email,
        "Akun role '{$user['role']}' mencoba login melalui portal '$portal'.",
        '/api/auth/login.php',
        'Blocked',
        $user['name']
    );
    if ($portal === 'admin') {
        create_security_alert(
            $db,
            'privilege_escalation_attempt',
            'Percobaan Login Admin oleh Akun Non-Admin',
            "Akun {$user['email']} (role: {$user['role']}) mencoba masuk melalui portal login Admin dari IP $ip.",
            'critical',
            $ip,
            (int)$user['id'],
            $user['name']
        );
    }
    respond(403, ['error' => $portal === 'admin'
        ? 'Akun ini bukan admin. Akses ditolak.'
        : 'Akun admin tidak bisa masuk lewat login pengunjung.']);
}

session_regenerate_id(true);
$_SESSION['user'] = ['id' => (int)$user['id'], 'name' => $user['name'], 'email' => $user['email'], 'role' => $user['role']];
$_SESSION['last_activity'] = time();

log_login_attempt($db, (int)$user['id'], $email, $user['role'], 'success', $ip, 'Login berhasil melalui portal ' . $portal);
log_security_event(
    $user['role'] === 'admin' ? 'admin_login' : 'user_login',
    'low',
    (int)$user['id'],
    $user['email'],
    "Login berhasil ke portal $portal sebagai {$user['role']}.",
    '/api/auth/login.php',
    'Success',
    $user['name']
);
log_activity((int)$user['id'], 'Login berhasil ke portal ' . $portal, $user['role'] === 'admin' ? 'Admin Login' : 'User Login', '-', 'Login berhasil dari IP ' . $ip, 'Berhasil');

respond(200, [
    'user' => $_SESSION['user'],
    'csrf_token' => csrf_token(),
]);
