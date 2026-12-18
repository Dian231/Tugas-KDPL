<?php
require_once __DIR__ . '/../helpers.php';

require_post_method();

$in       = json_input();
$rawEmail = $in['email'] ?? '';
$password = $in['password'] ?? '';
$portal   = $in['portal'] ?? '';

if (!is_string($rawEmail) || !is_string($password) || !is_string($portal)) {
    respond(422, ['error' => 'Format input login tidak valid.']);
}

$email = strtolower(trim($rawEmail));

if (!in_array($portal, ['admin', 'visitor'], true)) respond(422, ['error' => 'Portal tidak valid.']);
if ($email === '' || $password === '') respond(422, ['error' => 'Email dan password wajib diisi.']);

$db = db();
ensure_analytics_schema($db);
ensure_security_schema($db);
$ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';

$lockoutMsg = check_login_lockout($db, $ip, $email);
if ($lockoutMsg !== null) {
    log_security_event(
        'login_lockout',
        'critical',
        null,
        $email,
        "Percobaan login ditolak karena masa lockout aktif (IP: $ip, portal: $portal).",
        '/api/auth/login.php',
        'Blocked',
        $email
    );
    respond(429, ['error' => $lockoutMsg]);
}

$stmt = $db->prepare('SELECT id, name, email, password_hash, role FROM users WHERE LOWER(email) = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user) {
    password_verify($password, '$2y$10$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG');
    log_login_attempt($db, null, $email, $portal, 'failed', $ip, 'Email atau password salah');
    log_security_event(
        'login_failed',
        'low',
        null,
        $email,
        "Percobaan login gagal untuk email $email pada portal $portal.",
        '/api/auth/login.php',
        'Failed',
        $email
    );
    evaluate_login_threats($db, $ip, $email, null);
    respond(401, ['error' => 'Email atau password salah.']);
}

if (!password_verify($password, $user['password_hash'])) {
    log_login_attempt($db, (int)$user['id'], $email, $portal, 'failed', $ip, 'Email atau password salah');
    log_security_event(
        'login_failed',
        'low',
        (int)$user['id'],
        $email,
        "Percobaan login gagal untuk akun {$user['email']} pada portal $portal.",
        '/api/auth/login.php',
        'Failed',
        $user['name']
    );
    evaluate_login_threats($db, $ip, $email, (int)$user['id']);
    respond(401, ['error' => 'Email atau password salah.']);
}

if ($user['role'] !== $portal) {
    log_login_attempt($db, (int)$user['id'], $email, $user['role'], 'failed', $ip, 'Portal mismatch (' . $portal . ')');
    log_security_event(
        'portal_mismatch',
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
            'portal_mismatch',
            'Percobaan Login Admin oleh Akun Non-Admin',
            "Akun {$user['email']} (role: {$user['role']}) mencoba masuk melalui portal login Admin dari IP $ip.",
            'critical',
            $ip,
            (int)$user['id'],
            $user['name']
        );
    }
    respond(401, ['error' => 'Email atau password salah.']);
}

session_regenerate_id(true);
if (!isset($_SESSION['tab_sessions']) || !is_array($_SESSION['tab_sessions'])) {
    $_SESSION['tab_sessions'] = [];
}
$oldTabId = current_tab_id();
if ($oldTabId !== null) {
    unset($_SESSION['tab_sessions'][$oldTabId], $_SESSION['tab_expired_notices'][$oldTabId]);
}

$newTabId = bin2hex(random_bytes(16));
$newCsrf = bin2hex(random_bytes(32));
$loggedUser = ['id' => (int)$user['id'], 'name' => $user['name'], 'email' => $user['email'], 'role' => $user['role']];
$_SESSION['tab_sessions'][$newTabId] = [
    'user'          => $loggedUser,
    'last_activity' => time(),
    'csrf_token'    => $newCsrf,
];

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
    'user'       => $loggedUser,
    'tab_id'     => $newTabId,
    'csrf_token' => $newCsrf,
]);
