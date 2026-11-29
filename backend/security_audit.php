<?php
require_once __DIR__ . '/helpers.php';
require_role('admin');

$db = db();
ensure_security_schema($db);
ensure_analytics_schema($db);

$method = $_SERVER['REQUEST_METHOD'];

// --- POST: mark a security event as handled ---
if ($method === 'POST') {
    verify_csrf();
    $in = json_input();
    $admin = current_user();
    $id = isset($in['id']) ? (int)$in['id'] : 0;
    $action = $in['action'] ?? 'handle';

    if ($id <= 0) respond(422, ['error' => 'ID tidak valid.']);

    if ($action === 'handle') {
        $stmt = $db->prepare("UPDATE security_events SET status='handled', handled_by=?, handled_at=NOW() WHERE id=?");
        $stmt->execute([$admin['id'], $id]);
        log_activity((int)$admin['id'], "Menandai security event #$id sebagai ditangani", 'Security Audit', null, null, 'Berhasil');
        respond(200, ['success' => true]);
    }

    respond(422, ['error' => 'Aksi tidak dikenal.']);
}

// --- GET: fetch security events, login history, checklist, overview ---
$section = $_GET['section'] ?? 'events';

if ($section === 'events') {
    $severity  = $_GET['severity'] ?? '';
    $status    = $_GET['status'] ?? '';
    $eventType = $_GET['event_type'] ?? '';
    $page      = max(1, (int)($_GET['page'] ?? 1));
    $perPage   = 20;
    $offset    = ($page - 1) * $perPage;

    $where = ['1=1'];
    $params = [];

    if (in_array($severity, ['info','warning','critical'])) {
        $where[] = 'severity = ?'; $params[] = $severity;
    }
    if (in_array($status, ['open','handled'])) {
        $where[] = 'se.status = ?'; $params[] = $status;
    }
    if ($eventType !== '') {
        $where[] = 'se.event_type = ?'; $params[] = $eventType;
    }
    if (!empty($_GET['start'])) {
        $where[] = 'DATE(se.created_at) >= ?'; $params[] = date('Y-m-d', strtotime($_GET['start']));
    }
    if (!empty($_GET['end'])) {
        $where[] = 'DATE(se.created_at) <= ?'; $params[] = date('Y-m-d', strtotime($_GET['end']));
    }

    $whereSQL = implode(' AND ', $where);

    $countStmt = $db->prepare("SELECT COUNT(*) FROM security_events se WHERE $whereSQL");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $params[] = $perPage; $params[] = $offset;
    $stmt = $db->prepare("
        SELECT se.*,
               u.name AS handled_by_name
        FROM security_events se
        LEFT JOIN users u ON u.id = se.handled_by
        WHERE $whereSQL
        ORDER BY se.created_at DESC
        LIMIT ? OFFSET ?
    ");
    $stmt->execute($params);
    $events = $stmt->fetchAll();

    // Summary counts
    $summaryStmt = $db->query("
        SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN status='open' THEN 1 ELSE 0 END) AS open_count,
            SUM(CASE WHEN severity='critical' THEN 1 ELSE 0 END) AS critical_count,
            SUM(CASE WHEN severity='warning' THEN 1 ELSE 0 END) AS warning_count,
            SUM(CASE WHEN severity='info' THEN 1 ELSE 0 END) AS info_count
        FROM security_events
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
    ");
    $summary = $summaryStmt->fetch();

    respond(200, [
        'events'   => $events,
        'total'    => $total,
        'page'     => $page,
        'per_page' => $perPage,
        'summary'  => $summary,
    ]);
}

if ($section === 'login_history') {
    $page    = max(1, (int)($_GET['page'] ?? 1));
    $perPage = 20;
    $offset  = ($page - 1) * $perPage;
    $status  = $_GET['status'] ?? '';

    $where  = ['1=1'];
    $params = [];
    if (in_array($status, ['success','failed'])) {
        $where[] = 'll.status = ?'; $params[] = $status;
    }
    if (!empty($_GET['start'])) {
        $where[] = 'DATE(ll.created_at) >= ?'; $params[] = date('Y-m-d', strtotime($_GET['start']));
    }
    if (!empty($_GET['end'])) {
        $where[] = 'DATE(ll.created_at) <= ?'; $params[] = date('Y-m-d', strtotime($_GET['end']));
    }
    $whereSQL = implode(' AND ', $where);

    $countStmt = $db->prepare("SELECT COUNT(*) FROM login_logs ll WHERE $whereSQL");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $params[] = $perPage; $params[] = $offset;
    $stmt = $db->prepare("
        SELECT ll.*, u.name AS user_name
        FROM login_logs ll
        LEFT JOIN users u ON u.id = ll.user_id
        WHERE $whereSQL
        ORDER BY ll.created_at DESC
        LIMIT ? OFFSET ?
    ");
    $stmt->execute($params);
    $logs = $stmt->fetchAll();

    respond(200, ['logs' => $logs, 'total' => $total, 'page' => $page, 'per_page' => $perPage]);
}

if ($section === 'checklist') {
    // Static checklist reflecting actual code review findings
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
            'description'    => 'Session menggunakan httponly cookie dan regenerasi ID saat login.',
            'passed'         => true,
            'evidence'       => 'helpers.php: session_set_cookie_params httponly=true, login.php: session_regenerate_id(true).',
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
            'evidence'       => 'helpers.php: sanitize_html() menghapus tag berbahaya, event handler, dan javascript: URI.',
            'recommendation' => null,
        ],
        [
            'id'             => 7,
            'category'       => 'Validation',
            'name'           => 'Input Validation',
            'description'    => 'Input pengguna divalidasi sebelum diproses.',
            'passed'         => true,
            'evidence'       => 'Setiap endpoint memvalidasi field wajib dan tipe data sebelum query.',
            'recommendation' => null,
        ],
        [
            'id'             => 8,
            'category'       => 'File Upload',
            'name'           => 'File Upload Validation',
            'description'    => 'File upload divalidasi tipe dan ukuran; disimpan di luar webroot atau diberi nama acak.',
            'passed'         => true,
            'evidence'       => 'upload_thumbnail.php memvalidasi MIME type (image/*) dan memberi nama acak dengan bin2hex.',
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
            'name'           => 'Security Event Logging',
            'description'    => 'Akses tidak sah dan kejadian keamanan dicatat tanpa menyimpan data sensitif.',
            'passed'         => true,
            'evidence'       => 'log_security_event() mencatat event_type, severity, IP, UA — tidak menyimpan password/token.',
            'recommendation' => null,
        ],
    ];

    respond(200, ['checklist' => $checklist]);
}

respond(400, ['error' => 'Section tidak dikenal.']);
