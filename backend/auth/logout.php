<?php
require_once __DIR__ . '/../helpers.php';

$u = current_user();
if ($u) {
    $isAdmin = ($u['role'] ?? '') === 'admin';
    log_security_event(
        $isAdmin ? 'admin_logout' : 'user_logout',
        'low',
        (int)$u['id'],
        $u['email'] ?? null,
        ($isAdmin ? 'Admin' : 'User') . ' melakukan logout dari sistem.',
        '/api/auth/logout.php',
        'Success',
        $u['name'] ?? null
    );
    log_activity((int)$u['id'], 'Logout dari sistem', $isAdmin ? 'Admin Logout' : 'User Logout', '-', 'Sesi pengguna diakhiri.', 'Berhasil');
}

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
}
session_destroy();

respond(200, ['message' => 'Logout berhasil.']);
