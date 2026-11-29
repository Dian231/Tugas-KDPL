<?php

require_once __DIR__ . '/helpers.php';
$current = require_auth();
verify_csrf();

$input = json_input();
$article_id = isset($input['article_id']) ? (int)$input['article_id'] : 0;
$title = sanitize_text_input((string)($input['title'] ?? ''), 200);
$game = sanitize_text_input((string)($input['game'] ?? ''), 80);
$summary = sanitize_text_input((string)($input['summary'] ?? ''), 1000);
$rawContent = (string)($input['content'] ?? '');
$statusRequested = trim((string)($input['status'] ?? 'pending'));

if ($statusRequested === 'published' && ($current['role'] ?? '') !== 'admin') {
    respond(403, ['error' => 'Akses ditolak. User tidak dapat menerbitkan revisi secara langsung.']);
}

if ($article_id <= 0 || $title === '' || $game === '') {
    respond(400, ['error' => 'ID artikel, judul, dan kategori wajib diisi.']);
}

$content = sanitize_html($rawContent);
audit_prompt_injection_pattern($title . "\n" . $summary . "\n" . $content, 'submit_update');
if ($summary === '' && $content === '') {
    respond(400, ['error' => 'Ringkasan atau isi artikel wajib diisi.']);
}
if ($summary === '' && $content !== '') {
    $plain = trim(preg_replace('/\s+/', ' ', strip_tags($content)));
    $summary = mb_strlen($plain) > 220 ? mb_substr($plain, 0, 217) . '...' : $plain;
}
if ($content === '') {
    $content = '<p>' . htmlspecialchars($summary, ENT_QUOTES, 'UTF-8') . '</p>';
}

$db = db();
ensure_articles_content_schema($db);

$stmt = $db->prepare('SELECT id, title FROM articles WHERE id = ? AND status = "published" LIMIT 1');
$stmt->execute([$article_id]);
$row = $stmt->fetch();
if (!$row) {
    respond(404, ['error' => 'Artikel target tidak ditemukan atau belum diterbitkan.']);
}

$ins = $db->prepare('INSERT INTO article_updates (article_id, title, game, summary, content, user_id, status) VALUES (?, ?, ?, ?, ?, ?, "pending")');
$ins->execute([$article_id, $title, $game, $summary, $content, $current['id']]);
$submissionId = (int)$db->lastInsertId();

log_activity(
    $current['id'],
    'Mengirim revisi artikel untuk persetujuan: "' . $title . '"',
    'Penulis mengirim artikel untuk persetujuan',
    $title,
    'Usulan revisi artikel #' . $article_id . ' (' . $game . ') oleh ' . $current['name'] . ' menunggu persetujuan admin.',
    'Menunggu Persetujuan'
);

respond(201, [
    'message' => 'Usulan revisi terkirim dan menunggu persetujuan admin.',
    'submission_id' => $submissionId,
]);
