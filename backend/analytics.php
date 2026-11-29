<?php
require_once __DIR__ . '/helpers.php';
// Admin only
require_role('admin');

$db = db();
ensure_analytics_schema($db);

// Parameters: period ('7', '30', '90', or 'custom')
$period = $_GET['period'] ?? '7';
$startDate = $_GET['start_date'] ?? '';
$endDate = $_GET['end_date'] ?? '';

// Determine date boundary
if ($period === 'custom' && !empty($startDate) && !empty($endDate)) {
    $start = date('Y-m-d', strtotime($startDate));
    $end = date('Y-m-d', strtotime($endDate));
} elseif ($period === '30') {
    $start = date('Y-m-d', strtotime('-29 days'));
    $end = date('Y-m-d');
} elseif ($period === '90') {
    $start = date('Y-m-d', strtotime('-89 days'));
    $end = date('Y-m-d');
} else {
    // Default 7 days
    $start = date('Y-m-d', strtotime('-6 days'));
    $end = date('Y-m-d');
}

// 1. CARDS METRICS
$totalVisitsStmt = $db->query("SELECT COUNT(*) FROM page_views");
$totalVisits = (int)$totalVisitsStmt->fetchColumn();

$uniqueVisitorsStmt = $db->query("SELECT COUNT(DISTINCT visitor_id) FROM page_views");
$uniqueVisitors = (int)$uniqueVisitorsStmt->fetchColumn();

$todayVisitsStmt = $db->query("SELECT COUNT(*) FROM page_views WHERE DATE(created_at) = CURDATE()");
$todayVisits = (int)$todayVisitsStmt->fetchColumn();

$todayLoginsStmt = $db->query("SELECT COUNT(*) FROM login_logs WHERE DATE(created_at) = CURDATE() AND status = 'success'");
$todayLogins = (int)$todayLoginsStmt->fetchColumn();

// 2. TIMELINE GENERATION (Continuous dates between $start and $end)
$datesMap = [];
$curr = strtotime($start);
$last = strtotime($end);

// Prevent excessive ranges
if (($last - $curr) > 365 * 86400) {
    $curr = $last - (365 * 86400);
}

while ($curr <= $last) {
    $dStr = date('Y-m-d', $curr);
    $dLabel = date('d M', $curr);
    $datesMap[$dStr] = [
        'date' => $dStr,
        'label' => $dLabel,
        'visits' => 0,
        'unique_visitors' => 0,
        'admin_success' => 0,
        'author_success' => 0,
        'admin_failed' => 0,
        'author_failed' => 0,
    ];
    $curr = strtotime('+1 day', $curr);
}

// 3. TRAFFIC TIME-SERIES (Pageviews & Unique Visitors)
$trafficStmt = $db->prepare("
    SELECT 
        DATE(created_at) as visit_date,
        COUNT(*) as total_views,
        COUNT(DISTINCT visitor_id) as unique_users
    FROM page_views 
    WHERE DATE(created_at) >= ? AND DATE(created_at) <= ?
    GROUP BY DATE(created_at)
    ORDER BY visit_date ASC
");
$trafficStmt->execute([$start, $end]);
while ($row = $trafficStmt->fetch()) {
    $d = $row['visit_date'];
    if (isset($datesMap[$d])) {
        $datesMap[$d]['visits'] = (int)$row['total_views'];
        $datesMap[$d]['unique_visitors'] = (int)$row['unique_users'];
    }
}

// 4. LOGIN ACTIVITY TIME-SERIES (Admin vs Penulis, Success vs Failed)
$loginStmt = $db->prepare("
    SELECT 
        DATE(created_at) as log_date,
        SUM(CASE WHEN role = 'admin' AND status = 'success' THEN 1 ELSE 0 END) as adm_succ,
        SUM(CASE WHEN role != 'admin' AND status = 'success' THEN 1 ELSE 0 END) as auth_succ,
        SUM(CASE WHEN role = 'admin' AND status = 'failed' THEN 1 ELSE 0 END) as adm_fail,
        SUM(CASE WHEN role != 'admin' AND status = 'failed' THEN 1 ELSE 0 END) as auth_fail
    FROM login_logs 
    WHERE DATE(created_at) >= ? AND DATE(created_at) <= ?
    GROUP BY DATE(created_at)
    ORDER BY log_date ASC
");
$loginStmt->execute([$start, $end]);
while ($row = $loginStmt->fetch()) {
    $d = $row['log_date'];
    if (isset($datesMap[$d])) {
        $datesMap[$d]['admin_success'] = (int)$row['adm_succ'];
        $datesMap[$d]['author_success'] = (int)$row['auth_succ'];
        $datesMap[$d]['admin_failed'] = (int)$row['adm_fail'];
        $datesMap[$d]['author_failed'] = (int)$row['auth_fail'];
    }
}

$timeline = array_values($datesMap);

// 5. POPULAR PAGES (Top visited pages)
$popularStmt = $db->prepare("
    SELECT 
        page_url,
        COALESCE(page_title, page_url) as page_title,
        COUNT(*) as visit_count,
        COUNT(DISTINCT visitor_id) as unique_count
    FROM page_views 
    WHERE DATE(created_at) >= ? AND DATE(created_at) <= ?
    GROUP BY page_url, page_title
    ORDER BY visit_count DESC
    LIMIT 7
");
$popularStmt->execute([$start, $end]);
$popularRaw = $popularStmt->fetchAll();

// Calculate total views in this period for percentage
$periodTotalViews = 0;
foreach ($popularRaw as $p) {
    $periodTotalViews += (int)$p['visit_count'];
}

$popularPages = array_map(function($p) use ($periodTotalViews) {
    $count = (int)$p['visit_count'];
    $pct = $periodTotalViews > 0 ? round(($count / $periodTotalViews) * 100, 1) : 0;
    return [
        'page_url' => $p['page_url'],
        'page_title' => $p['page_title'],
        'visits' => $count,
        'unique_visitors' => (int)$p['unique_count'],
        'percentage' => $pct
    ];
}, $popularRaw);

respond(200, [
    'cards' => [
        'total_visits' => $totalVisits,
        'unique_visitors' => $uniqueVisitors,
        'today_visits' => $todayVisits,
        'today_logins' => $todayLogins,
    ],
    'period' => [
        'type' => $period,
        'start_date' => $start,
        'end_date' => $end,
    ],
    'traffic_chart' => $timeline,
    'login_chart' => $timeline,
    'popular_pages' => $popularPages
]);
