<?php
require_once __DIR__ . '/helpers.php';
// Admin can view activity log
require_role('admin');
$db = db();
ensure_activity_log_schema($db);

// Fetch logs joined with users
$cols = $db->query("SHOW COLUMNS FROM activity_log")->fetchAll(PDO::FETCH_COLUMN);
$hasStructuredCols = in_array('activity_type', $cols);

if ($hasStructuredCols) {
    $stmt = $db->query('
        SELECT 
            al.id, 
            al.user_id,
            COALESCE(u.name, "Pengguna") as user_name,
            COALESCE(u.email, "") as user_email,
            COALESCE(u.role, "visitor") as user_role,
            al.activity_type,
            al.article_title,
            al.details,
            al.status,
            al.action,
            al.created_at
        FROM activity_log al 
        LEFT JOIN users u ON al.user_id = u.id 
        ORDER BY al.created_at DESC
    ');
} else {
    $stmt = $db->query('
        SELECT 
            al.id, 
            al.user_id,
            COALESCE(u.name, "Pengguna") as user_name,
            COALESCE(u.email, "") as user_email,
            COALESCE(u.role, "visitor") as user_role,
            al.action,
            al.created_at
        FROM activity_log al 
        LEFT JOIN users u ON al.user_id = u.id 
        ORDER BY al.created_at DESC
    ');
}

$rawLogs = $stmt->fetchAll();

// Normalize each log entry for UI consistency
$logs = array_map(function($l) {
    $action = $l['action'] ?? '';
    $type = $l['activity_type'] ?? '';
    $title = $l['article_title'] ?? '';
    $details = $l['details'] ?? '';
    $status = $l['status'] ?? '';
    
    // Fallback parsing for legacy records where only action string was saved
    if (empty($type)) {
        if (stripos($action, 'menyetujui') !== false || stripos($action, 'terbit') !== false) {
            $type = 'Admin menyetujui artikel';
            $status = 'Berhasil';
        } elseif (stripos($action, 'menolak') !== false) {
            $type = 'Admin menolak artikel';
            $status = 'Ditolak';
        } elseif (stripos($action, 'revisi') !== false) {
            $type = 'Admin meminta revisi artikel';
            $status = 'Perlu Revisi';
        } elseif (stripos($action, 'hapus') !== false) {
            $type = 'Admin menghapus artikel';
            $status = 'Berhasil';
        } elseif (stripos($action, 'pdf') !== false) {
            $type = 'Penulis mengunggah PDF';
            $status = 'Berhasil';
        } elseif (stripos($action, 'kirim') !== false || stripos($action, 'persetujuan') !== false) {
            $type = 'Penulis mengirim artikel untuk persetujuan';
            $status = 'Menunggu Persetujuan';
        } elseif (stripos($action, 'edit') !== false || stripos($action, 'ubah') !== false) {
            $type = 'Admin mengedit artikel';
            $status = 'Berhasil';
        } else {
            $type = 'Penulis membuat artikel';
            $status = 'Berhasil';
        }
    }
    
    if (empty($title) || $title === '-') {
        if (preg_match('/["\']([^"\']+)["\']/', $action, $m)) {
            $title = $m[1];
        } elseif (preg_match('/:\s*(.+?)(?:\s*\(|$)/', $action, $m)) {
            $title = trim($m[1]);
        } else {
            $title = '-';
        }
    }
    
    if (empty($details)) {
        $details = $action;
    }
    if (empty($status)) {
        $status = 'Berhasil';
    }

    return [
        'id' => (int)$l['id'],
        'user_id' => (int)$l['user_id'],
        'user_name' => $l['user_name'],
        'user_email' => $l['user_email'],
        'user_role' => $l['user_role'] === 'admin' ? 'Admin' : 'Penulis',
        'activity_type' => $type,
        'article_title' => $title,
        'details' => $details,
        'status' => $status,
        'action' => $action,
        'created_at' => $l['created_at'],
    ];
}, $rawLogs);

// Real Stats Calculation
$total = count($logs);
$today = 0;
$todayDate = date('Y-m-d');
$published = 0;
$rejected = 0;

foreach ($logs as $item) {
    if (substr($item['created_at'], 0, 10) === $todayDate) {
        $today++;
    }
    $t = strtolower($item['activity_type']);
    if (strpos($t, 'menyetujui') !== false || strpos($t, 'menerbitkan') !== false) {
        $published++;
    }
    if (strpos($t, 'menolak') !== false || $item['status'] === 'Ditolak') {
        $rejected++;
    }
}

respond(200, [
    'logs' => $logs,
    'stats' => [
        'total' => $total,
        'today' => $today,
        'published' => $published,
        'rejected' => $rejected
    ]
]);
