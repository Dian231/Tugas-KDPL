<?php
require_once __DIR__ . '/../helpers.php';

require_post_method();

$u = current_user();
$tabId = current_tab_id();

if ($u) {
    verify_csrf();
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

if ($tabId !== null) {
    unset($_SESSION['tab_sessions'][$tabId], $_SESSION['tab_expired_notices'][$tabId]);
}

if (empty($_SESSION['tab_sessions'])) {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires'  => time() - 42000,
            'path'     => $p['path'] ?: '/',
            'domain'   => $p['domain'] ?? '',
            'secure'   => (bool)($p['secure'] ?? false),
            'httponly' => (bool)($p['httponly'] ?? true),
            'samesite' => $p['samesite'] ?? 'Strict',
        ]);
    }
    session_destroy();
}

respond(200, ['message' => 'Logout berhasil.']);
