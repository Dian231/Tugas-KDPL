<?php
// Endpoint to record user/admin activities
require_once __DIR__ . '/helpers.php';
$current = current_user();
if (!$current) respond(401, ['error' => 'Belum login.']);

$input = json_input();
$type = $input['activity_type'] ?? 'Aktivitas Pengguna';
$title = $input['article_title'] ?? '-';
$details = $input['details'] ?? ($input['action'] ?? $type);
$status = $input['status'] ?? 'Berhasil';
$action = $input['action'] ?? ($type . ($title && $title !== '-' ? ': "' . $title . '"' : ''));

log_activity($current['id'], $action, $type, $title, $details, $status);

respond(201, ['message' => 'Aktivitas berhasil dicatat.']);
