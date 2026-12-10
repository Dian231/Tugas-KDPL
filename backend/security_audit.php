<?php
require_once __DIR__ . '/helpers.php';
$admin = require_role('admin');

$db = db();
ensure_security_schema($db);
ensure_analytics_schema($db);

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    verify_csrf();
    $in = json_input();
    $id = isset($in['id']) ? (int)$in['id'] : 0;
    $action = $in['action'] ?? 'handle';

    if ($id <= 0) respond(422, ['error' => 'ID tidak valid.']);

    if ($action === 'handle') {
        $stmt = $db->prepare("UPDATE security_events SET status='handled', handled_by=?, handled_at=NOW() WHERE id=?");
        $stmt->execute([$admin['id'], $id]);
        log_activity((int)$admin['id'], "Menandai security event #$id sebagai ditangani", 'Security Audit', null, null, 'Berhasil');
        respond(200, ['success' => true]);
    }

    if ($action === 'resolve_alert') {
        $stmt = $db->prepare("UPDATE security_alerts SET status='resolved', resolved_by=?, resolved_at=NOW() WHERE id=?");
        $stmt->execute([$admin['id'], $id]);
        log_activity((int)$admin['id'], "Menyelesaikan security alert #$id", 'Security Audit', null, null, 'Berhasil');
        respond(200, ['success' => true]);
    }

    if ($action === 'unblock_ip') {
        $stmt = $db->prepare("UPDATE blocked_ips SET blocked_until = NOW() WHERE id = ?");
        $stmt->execute([$id]);
        log_activity((int)$admin['id'], "Membuka blokir IP #$id", 'Security Audit', null, null, 'Berhasil');
        respond(200, ['success' => true]);
    }

    respond(422, ['error' => 'Aksi tidak dikenal.']);
}

$section = $_GET['section'] ?? 'events';

if ($section === 'overview') {
    $totalEvents = (int)$db->query("SELECT COUNT(*) FROM security_events")->fetchColumn();
    $totalSuccessLogins = (int)$db->query("SELECT COUNT(*) FROM login_logs WHERE status = 'success'")->fetchColumn();
    $totalFailedLogins = (int)$db->query("SELECT COUNT(*) FROM login_logs WHERE status = 'failed'")->fetchColumn();
    $totalSuspicious = (int)$db->query("SELECT COUNT(*) FROM security_events WHERE event_status = 'Suspicious' OR threat_level IN ('medium','high','critical')")->fetchColumn();
    $totalBlocked = (int)$db->query("SELECT COUNT(*) FROM security_events WHERE event_status = 'Blocked'")->fetchColumn();
    $criticalAlerts = (int)$db->query("SELECT COUNT(*) FROM security_alerts WHERE threat_level = 'critical' AND status = 'open'")->fetchColumn();
    $openAlerts = (int)$db->query("SELECT COUNT(*) FROM security_alerts WHERE status = 'open'")->fetchColumn();
    $blockedIpsCount = (int)$db->query("SELECT COUNT(*) FROM blocked_ips WHERE blocked_until > NOW()")->fetchColumn();

    $threatSummary = $db->query("
        SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN status='open' THEN 1 ELSE 0 END) AS open_count,
            SUM(CASE WHEN threat_level='critical' THEN 1 ELSE 0 END) AS critical_count,
            SUM(CASE WHEN threat_level='high' THEN 1 ELSE 0 END) AS high_count,
            SUM(CASE WHEN threat_level='medium' THEN 1 ELSE 0 END) AS medium_count,
            SUM(CASE WHEN threat_level='low' THEN 1 ELSE 0 END) AS low_count
        FROM security_events
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
    ")->fetch();

    $topSuspiciousIps = $db->query("
        SELECT
            ip_address,
            COUNT(*) AS total_attempts,
            SUM(CASE WHEN event_status='Blocked' THEN 1 ELSE 0 END) AS blocked_count,
            SUM(CASE WHEN event_status='Suspicious' OR event_status='Failed' THEN 1 ELSE 0 END) AS suspicious_count,
            MAX(created_at) AS last_seen
        FROM security_events
        WHERE ip_address IS NOT NULL AND ip_address != ''
          AND (event_status IN ('Failed','Blocked','Suspicious') OR threat_level IN ('medium','high','critical'))
        GROUP BY ip_address
        ORDER BY total_attempts DESC, last_seen DESC
        LIMIT 10
    ")->fetchAll();

    $recentThreats = $db->query("
        SELECT id, event_type, threat_level, event_status, username, user_email, ip_address, details, endpoint, created_at
        FROM security_events
        WHERE threat_level IN ('medium','high','critical') OR event_status IN ('Blocked','Suspicious')
        ORDER BY created_at DESC
        LIMIT 10
    ")->fetchAll();

    respond(200, [
        'overview' => [
            'total_events'            => $totalEvents,
            'total_successful_logins' => $totalSuccessLogins,
            'total_failed_logins'     => $totalFailedLogins,
            'total_suspicious'        => $totalSuspicious,
            'total_blocked'           => $totalBlocked,
            'critical_alerts'         => $criticalAlerts,
            'open_alerts'             => $openAlerts,
            'blocked_ips_count'       => $blockedIpsCount,
        ],
        'threat_summary'     => $threatSummary,
        'top_suspicious_ips' => $topSuspiciousIps,
        'recent_threats'     => $recentThreats,
    ]);
}

if ($section === 'events') {
    $threatLevel = $_GET['threat_level'] ?? ($_GET['severity'] ?? '');
    $eventStatus = $_GET['event_status'] ?? '';
    $status      = $_GET['status'] ?? '';
    $eventType   = $_GET['event_type'] ?? '';
    $page        = max(1, (int)($_GET['page'] ?? 1));
    $perPage     = 20;
    $offset      = ($page - 1) * $perPage;

    $where = ['1=1'];
    $params = [];

    if (in_array($threatLevel, ['low', 'medium', 'high', 'critical'], true)) {
        $where[] = 'se.threat_level = ?';
        $params[] = $threatLevel;
    } elseif (in_array($threatLevel, ['info', 'warning', 'critical'], true)) {
        $where[] = 'se.severity = ?';
        $params[] = $threatLevel;
    }
    if (in_array($eventStatus, ['Success', 'Failed', 'Blocked', 'Suspicious'], true)) {
        $where[] = 'se.event_status = ?';
        $params[] = $eventStatus;
    }
    if (in_array($status, ['open', 'handled'], true)) {
        $where[] = 'se.status = ?';
        $params[] = $status;
    }
    if ($eventType !== '') {
        $where[] = 'se.event_type LIKE ?';
        $params[] = '%' . $eventType . '%';
    }
    if (!empty($_GET['start'])) {
        $where[] = 'DATE(se.created_at) >= ?';
        $params[] = date('Y-m-d', strtotime($_GET['start']));
    }
    if (!empty($_GET['end'])) {
        $where[] = 'DATE(se.created_at) <= ?';
        $params[] = date('Y-m-d', strtotime($_GET['end']));
    }

    $whereSQL = implode(' AND ', $where);

    $countStmt = $db->prepare("SELECT COUNT(*) FROM security_events se WHERE $whereSQL");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $stmt = $db->prepare("
        SELECT se.id, se.event_type, se.severity, se.threat_level, se.event_status,
               se.user_id, se.username, se.user_email, se.ip_address, se.user_agent,
               se.details, se.endpoint, se.status, se.handled_by, se.handled_at, se.created_at,
               u.name AS handled_by_name
        FROM security_events se
        LEFT JOIN users u ON u.id = se.handled_by
        WHERE $whereSQL
        ORDER BY se.created_at DESC, se.id DESC
        LIMIT $perPage OFFSET $offset
    ");
    $stmt->execute($params);
    $events = $stmt->fetchAll();

    $summary = $db->query("
        SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN status='open' THEN 1 ELSE 0 END) AS open_count,
            SUM(CASE WHEN threat_level='critical' THEN 1 ELSE 0 END) AS critical_count,
            SUM(CASE WHEN threat_level='high' THEN 1 ELSE 0 END) AS high_count,
            SUM(CASE WHEN threat_level='medium' THEN 1 ELSE 0 END) AS medium_count,
            SUM(CASE WHEN threat_level='low' THEN 1 ELSE 0 END) AS low_count,
            SUM(CASE WHEN severity='warning' THEN 1 ELSE 0 END) AS warning_count,
            SUM(CASE WHEN severity='info' THEN 1 ELSE 0 END) AS info_count
        FROM security_events
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
    ")->fetch();

    respond(200, [
        'events'   => $events,
        'total'    => $total,
        'page'     => $page,
        'per_page' => $perPage,
        'summary'  => $summary,
    ]);
}

if ($section === 'event_detail') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id <= 0) respond(422, ['error' => 'ID event tidak valid.']);
    $stmt = $db->prepare("
        SELECT se.id, se.event_type, se.severity, se.threat_level, se.event_status,
               se.user_id, se.username, se.user_email, se.ip_address, se.user_agent,
               se.details, se.endpoint, se.status, se.handled_by, se.handled_at, se.created_at,
               u.name AS handled_by_name
        FROM security_events se
        LEFT JOIN users u ON u.id = se.handled_by
        WHERE se.id = ?
        LIMIT 1
    ");
    $stmt->execute([$id]);
    $event = $stmt->fetch();
    if (!$event) respond(404, ['error' => 'Security event tidak ditemukan.']);
    respond(200, ['event' => $event]);
}

if ($section === 'alerts') {
    $threatLevel = $_GET['threat_level'] ?? '';
    $status = $_GET['status'] ?? '';
    $where = ['1=1'];
    $params = [];
    if (in_array($threatLevel, ['low', 'medium', 'high', 'critical'], true)) {
        $where[] = 'sa.threat_level = ?';
        $params[] = $threatLevel;
    }
    if (in_array($status, ['open', 'acknowledged', 'resolved'], true)) {
        $where[] = 'sa.status = ?';
        $params[] = $status;
    }
    $whereSQL = implode(' AND ', $where);

    $stmt = $db->prepare("
        SELECT sa.*, u.name AS resolved_by_name
        FROM security_alerts sa
        LEFT JOIN users u ON u.id = sa.resolved_by
        WHERE $whereSQL
        ORDER BY FIELD(sa.status, 'open', 'acknowledged', 'resolved'), sa.created_at DESC
        LIMIT 50
    ");
    $stmt->execute($params);
    $alerts = $stmt->fetchAll();

    $blockedIps = $db->query("
        SELECT id, ip_address, reason, failed_attempts, blocked_until, created_at,
               (blocked_until > NOW()) AS is_active
        FROM blocked_ips
        ORDER BY created_at DESC
        LIMIT 30
    ")->fetchAll();

    respond(200, [
        'alerts'      => $alerts,
        'blocked_ips' => $blockedIps,
    ]);
}

if ($section === 'login_history') {
    $page    = max(1, (int)($_GET['page'] ?? 1));
    $perPage = 20;
    $offset  = ($page - 1) * $perPage;
    $status  = $_GET['status'] ?? '';

    $where  = ['1=1'];
    $params = [];
    if (in_array($status, ['success', 'failed'], true)) {
        $where[] = 'll.status = ?';
        $params[] = $status;
    }
    if (!empty($_GET['start'])) {
        $where[] = 'DATE(ll.created_at) >= ?';
        $params[] = date('Y-m-d', strtotime($_GET['start']));
    }
    if (!empty($_GET['end'])) {
        $where[] = 'DATE(ll.created_at) <= ?';
        $params[] = date('Y-m-d', strtotime($_GET['end']));
    }
    $whereSQL = implode(' AND ', $where);

    $countStmt = $db->prepare("SELECT COUNT(*) FROM login_logs ll WHERE $whereSQL");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $stmt = $db->prepare("
        SELECT ll.id, ll.user_id, ll.email, ll.role, ll.status, ll.ip_address, ll.notes, ll.created_at,
               u.name AS user_name
        FROM login_logs ll
        LEFT JOIN users u ON u.id = ll.user_id
        WHERE $whereSQL
        ORDER BY ll.created_at DESC, ll.id DESC
        LIMIT $perPage OFFSET $offset
    ");
    $stmt->execute($params);
    $logs = $stmt->fetchAll();

    respond(200, ['logs' => $logs, 'total' => $total, 'page' => $page, 'per_page' => $perPage]);
}

if ($section === 'checklist') {
    $checklist = [
        [
            'id'             => 1,
            'category'       => 'Database',
            'name'           => 'Prepared Statements',
            'description'    => 'Semua query database menggunakan PDO prepared statements.',
            'passed'         => true,
            'evidence'       => 'Semua endpoint backend menggunakan $db->prepare() + execute().',
            'recommendation' => null,
        ],
        [
            'id'             => 2,
            'category'       => 'Authentication',
            'name'           => 'Password Hashing',
            'description'    => 'Password disimpan menggunakan bcrypt (password_hash).',
            'passed'         => true,
            'evidence'       => 'register.php menggunakan password_hash() dan login.php menggunakan password_verify().',
            'recommendation' => null,
        ],
        [
            'id'             => 3,
            'category'       => 'Authentication',
            'name'           => 'Session Security',
            'description'    => 'Session menggunakan httponly cookie, regenerasi ID saat login, dan idle timeout 30 menit.',
            'passed'         => true,
            'evidence'       => 'helpers.php: session_set_cookie_params httponly=true + idle timeout 1800s, login.php: session_regenerate_id(true).',
            'recommendation' => null,
        ],
        [
            'id'             => 4,
            'category'       => 'Authorization',
            'name'           => 'Role-Based Access Control',
            'description'    => 'Semua endpoint admin dilindungi require_role("admin").',
            'passed'         => true,
            'evidence'       => 'analytics.php, security_audit.php, admin_articles.php, dll menggunakan require_role().',
            'recommendation' => null,
        ],
        [
            'id'             => 5,
            'category'       => 'Security',
            'name'           => 'CSRF Protection',
            'description'    => 'Token CSRF diverifikasi pada semua request POST yang mengubah data.',
            'passed'         => true,
            'evidence'       => 'helpers.php: verify_csrf() menggunakan hash_equals(); frontend mengirim X-CSRF-Token.',
            'recommendation' => null,
        ],
        [
            'id'             => 6,
            'category'       => 'Security',
            'name'           => 'XSS Prevention',
            'description'    => 'Konten HTML artikel disanitasi sebelum disimpan ke database.',
            'passed'         => true,
            'evidence'       => 'helpers.php: sanitize_html() berbasis DOMDocument allowlist menghapus tag berbahaya dan javascript: URI.',
            'recommendation' => null,
        ],
        [
            'id'             => 7,
            'category'       => 'Validation',
            'name'           => 'Input Validation',
            'description'    => 'Input pengguna divalidasi sebelum diproses.',
            'passed'         => true,
            'evidence'       => 'Setiap endpoint memvalidasi field wajib dan menyaring input via sanitize_text_input().',
            'recommendation' => null,
        ],
        [
            'id'             => 8,
            'category'       => 'File Upload',
            'name'           => 'File Upload Validation',
            'description'    => 'File upload divalidasi tipe dan ukuran; disimpan dengan nama acak.',
            'passed'         => true,
            'evidence'       => 'upload_thumbnail.php memvalidasi MIME type (image/*) dengan finfo dan memberi nama acak.',
            'recommendation' => null,
        ],
        [
            'id'             => 9,
            'category'       => 'Network',
            'name'           => 'CORS Configuration',
            'description'    => 'Header CORS dikonfigurasi hanya untuk origin frontend yang diizinkan.',
            'passed'         => true,
            'evidence'       => 'helpers.php: Access-Control-Allow-Origin menggunakan FRONTEND_ORIGIN dari config.php.',
            'recommendation' => null,
        ],
        [
            'id'             => 10,
            'category'       => 'Error Handling',
            'name'           => 'Error Handling',
            'description'    => 'Error tidak menampilkan stack trace atau detail database ke pengguna.',
            'passed'         => true,
            'evidence'       => 'PDO::ERRMODE_EXCEPTION ditangkap dengan try/catch; error_log() digunakan, bukan ditampilkan.',
            'recommendation' => null,
        ],
        [
            'id'             => 11,
            'category'       => 'Database',
            'name'           => 'Database Security',
            'description'    => 'Koneksi database menggunakan kredensial khusus; tidak ada akun root di produksi.',
            'passed'         => null,
            'evidence'       => 'Perlu dikonfirmasi: pastikan config.php tidak menggunakan root/tanpa password di produksi.',
            'recommendation' => 'Buat user MySQL khusus dengan hak akses terbatas untuk aplikasi ini.',
        ],
        [
            'id'             => 12,
            'category'       => 'Logging',
            'name'           => 'Security Event Logging & Threat Detection',
            'description'    => 'Login, logout, akses ilegal, IDOR, privilege escalation, dan brute force dicatat serta dideteksi otomatis.',
            'passed'         => true,
            'evidence'       => 'log_security_event(), evaluate_login_threats(), dan blocked_ips aktif tanpa menyimpan password/token.',
            'recommendation' => null,
        ],
    ];

    respond(200, ['checklist' => $checklist]);
}

respond(400, ['error' => 'Section tidak dikenal.']);
