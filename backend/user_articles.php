<?php
// User/Contributor dashboard: draft milik user, status pengajuan/revisi, dan notifikasi admin
require_once __DIR__ . '/helpers.php';
$user = require_auth();

$db = db();
ensure_articles_content_schema($db);

// 1. Draft artikel milik user (belum diajukan atau masih draft)
$draftStmt = $db->prepare('
    SELECT id, title, slug, game, category_id, summary, content, thumbnail, status, created_at, updated_at
    FROM articles
    WHERE user_id = ? AND status = "draft"
    ORDER BY updated_at DESC, id DESC
');
$draftStmt->execute([$user['id']]);
$drafts = $draftStmt->fetchAll();

// 2. Riwayat pengajuan artikel baru & revisi artikel milik user
$subStmt = $db->prepare('
    SELECT 
        au.id,
        au.article_id,
        au.title,
        au.game,
        au.summary,
        au.content,
        au.status,
        au.rejection_reason,
        au.revision_note,
        au.reviewed_at,
        au.created_at,
        a.slug AS published_slug
    FROM article_updates au
    LEFT JOIN articles a ON au.article_id = a.id
    WHERE au.user_id = ?
    ORDER BY au.created_at DESC, au.id DESC
');
$subStmt->execute([$user['id']]);
$submissions = $subStmt->fetchAll();

// 3. Notifikasi persetujuan, penolakan, atau permintaan revisi
$notifications = array_values(array_filter($submissions, function ($s) {
    return in_array($s['status'], ['approved', 'rejected', 'revision'], true);
}));

respond(200, [
    'drafts' => $drafts,
    'submissions' => $submissions,
    'notifications' => $notifications,
]);
