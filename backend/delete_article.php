<?php

require_once __DIR__ . '/helpers.php';
$current = current_user();
if (!$current) respond(401, ['error' => 'Belum login.']);
verify_csrf();

$input = json_input();
$article_id = $input['article_id'] ?? $input['id'] ?? null;
if (!$article_id) respond(400, ['error' => 'ID artikel wajib disertakan.']);

$db = db();
$stmt = $db->prepare('SELECT id, user_id, title, game, status FROM articles WHERE id = ?');
$stmt->execute([$article_id]);
$row = $stmt->fetch();
if (!$row) respond(404, ['error' => 'Artikel tidak ditemukan.']);

$isAdmin = ($current['role'] ?? '') === 'admin';
$isOwnDraft = ((int)$row['user_id'] === (int)$current['id']) && (($row['status'] ?? '') === 'draft');
if (!$isAdmin && !$isOwnDraft) {
    log_security_event(
        'idor_attempt',
        'high',
        (int)$current['id'],
        $current['email'] ?? null,
        "Percobaan IDOR/Akses Ilegal: User {$current['email']} mencoba menghapus artikel #$article_id ('{$row['title']}', status: {$row['status']}).",
        '/api/delete_article.php',
        'Blocked',
        $current['name'] ?? null
    );
    create_security_alert(
        $db,
        'idor_attempt',
        'Percobaan Penghapusan Artikel Tanpa Izin',
        "User {$current['email']} mencoba menghapus artikel #$article_id tanpa hak akses.",
        'high',
        $_SERVER['REMOTE_ADDR'] ?? null,
        (int)$current['id'],
        $current['name'] ?? null
    );
    respond(403, ['error' => 'Tidak memiliki hak akses untuk menghapus artikel ini.']);
}

$articleTitle = $row['title'];
$game = $row['game'];

$del = $db->prepare('DELETE FROM articles WHERE id = ?');
$del->execute([$article_id]);

log_activity(
    $current['id'],
    'Menghapus artikel: "' . $articleTitle . '"',
    'Admin menghapus artikel',
    $articleTitle,
    'Artikel dengan ID #' . $article_id . ' (' . $game . ') telah dihapus permanen dari sistem.',
    'Berhasil'
);
log_security_event(
    $isAdmin ? 'admin_article_delete' : 'user_draft_delete',
    'low',
    (int)$current['id'],
    $current['email'] ?? null,
    ($isAdmin ? 'Admin' : 'User') . " menghapus artikel #$article_id ('$articleTitle').",
    '/api/delete_article.php',
    'Success',
    $current['name'] ?? null
);

respond(200, ['message' => 'Artikel berhasil dihapus.']);
