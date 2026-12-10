<?php

require_once __DIR__ . '/helpers.php';
require_post_method();
$admin = require_role('admin');
verify_csrf();

$input = json_input();
$update_id = $input['update_id'] ?? $input['id'] ?? null;
if (!$update_id) respond(400, ['error' => 'ID pembaruan tidak ditemukan.']);

$db = db();
ensure_articles_content_schema($db);

$stmt = $db->prepare('SELECT * FROM article_updates WHERE id = ? AND status = "pending"');
$stmt->execute([$update_id]);
$update = $stmt->fetch();
if (!$update) respond(404, ['error' => 'Artikel tidak ditemukan atau sudah tidak berstatus pending.']);

$articleContent = sanitize_html(!empty($update['content']) ? $update['content'] : $update['summary']);
$now = date('Y-m-d H:i:s');

$db->beginTransaction();
try {
    if (!empty($update['article_id'])) {
        $existStmt = $db->prepare('SELECT title, game, summary, content FROM articles WHERE id = ? LIMIT 1');
        $existStmt->execute([$update['article_id']]);
        $existArt = $existStmt->fetch();
        $hasRevisionChanges = !$existArt || (
            trim((string)$update['title']) !== (string)$existArt['title'] ||
            trim((string)$update['game']) !== (string)$existArt['game'] ||
            trim((string)$update['summary']) !== (string)$existArt['summary'] ||
            $articleContent !== (string)($existArt['content'] ?? '')
        );
        $revInc = $hasRevisionChanges ? 1 : 0;

        // Pertahankan pemilik asli artikel (jangan menimpa articles.user_id dengan pengaju revisi)
        $updStmt = $db->prepare('UPDATE articles SET title = ?, game = ?, summary = ?, content = ?, status = "published", published_at = COALESCE(published_at, ?), edit_count = edit_count + ? WHERE id = ?');
        $updStmt->execute([$update['title'], $update['game'], $update['summary'], $articleContent, $now, $revInc, $update['article_id']]);
        $publishedId = (int)$update['article_id'];
    } else {
        $slug = unique_article_slug($db, $update['title']);
        $insStmt = $db->prepare('INSERT INTO articles (title, slug, game, summary, content, user_id, status, published_at) VALUES (?, ?, ?, ?, ?, ?, "published", ?)');
        $insStmt->execute([$update['title'], $slug, $update['game'], $update['summary'], $articleContent, $update['user_id'], $now]);
        $publishedId = (int)$db->lastInsertId();
        $db->prepare('UPDATE article_updates SET article_id = ? WHERE id = ?')->execute([$publishedId, $update_id]);
    }

    $statStmt = $db->prepare('UPDATE article_updates SET status = "approved", reviewed_at = NOW() WHERE id = ?');
    $statStmt->execute([$update_id]);
    $db->commit();
} catch (Throwable $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    throw $e;
}

log_activity(
    $admin['id'],
    'Menyetujui dan menerbitkan artikel: "' . $update['title'] . '"',
    'Admin menyetujui artikel',
    $update['title'],
    'Artikel disetujui untuk kategori ' . $update['game'] . ' dan langsung diterbitkan ke portal publik.',
    'Berhasil'
);
log_security_event(
    'admin_article_approve',
    'low',
    (int)$admin['id'],
    $admin['email'] ?? null,
    "Admin menyetujui pengajuan/revisi #$update_id ('{$update['title']}').",
    '/api/approve_update.php',
    'Success',
    $admin['name'] ?? null
);

respond(200, [
    'message' => 'Artikel berhasil disetujui dan langsung diterbitkan ke halaman utama.',
    'article_id' => $publishedId,
]);
