<?php
// Admin only: Update an existing article (content, metadata, or status)
require_once __DIR__ . '/helpers.php';
$admin = require_role('admin');
verify_csrf();

$input = json_input();
$id = isset($input['id']) ? (int)$input['id'] : 0;
if ($id <= 0) {
    respond(400, ['error' => 'ID artikel tidak valid.']);
}

$db = db();
ensure_articles_content_schema($db);

$existingStmt = $db->prepare('SELECT * FROM articles WHERE id = ? LIMIT 1');
$existingStmt->execute([$id]);
$existing = $existingStmt->fetch();
if (!$existing) {
    respond(404, ['error' => 'Artikel tidak ditemukan.']);
}

$title = trim($input['title'] ?? $existing['title']);
$rawSlug = trim($input['slug'] ?? $existing['slug'] ?? $title);
$categoryId = isset($input['category_id']) && $input['category_id'] !== '' ? (int)$input['category_id'] : $existing['category_id'];
$game = trim($input['game'] ?? $existing['game']);
$authorName = trim($input['author_name'] ?? $existing['author_name'] ?? $admin['name']);
$thumbnail = array_key_exists('thumbnail', $input) ? trim((string)$input['thumbnail']) : ($existing['thumbnail'] ?? '');
$summary = trim($input['summary'] ?? ($input['excerpt'] ?? $existing['summary']));
$rawContent = array_key_exists('content', $input) ? (string)$input['content'] : ($existing['content'] ?? '');
$status = trim($input['status'] ?? $existing['status']);

if (!in_array($status, ['draft', 'pending', 'published', 'rejected'], true)) {
    $status = $existing['status'];
}

if ($title === '') {
    respond(400, ['error' => 'Judul artikel wajib diisi.']);
}

$content = sanitize_html($rawContent);
if ($summary === '' && $content !== '') {
    $plain = trim(preg_replace('/\s+/', ' ', strip_tags($content)));
    $summary = mb_strlen($plain) > 220 ? mb_substr($plain, 0, 217) . '...' : $plain;
}

if ($thumbnail !== '' && !preg_match('#^(https?://|/api/uploads/|uploads/)#i', $thumbnail)) {
    respond(400, ['error' => 'URL thumbnail tidak valid.']);
}

if ($categoryId !== null) {
    $cStmt = $db->prepare('SELECT id, name FROM categories WHERE id = ? LIMIT 1');
    $cStmt->execute([$categoryId]);
    $cat = $cStmt->fetch();
    if ($cat) {
        $game = $cat['name'];
    }
}

$slug = unique_article_slug($db, $rawSlug !== '' ? $rawSlug : $title, $id);
$publishedAt = $existing['published_at'];
if ($status === 'published' && empty($publishedAt)) {
    $publishedAt = date('Y-m-d H:i:s');
}

$upd = $db->prepare('
    UPDATE articles 
    SET title = ?, slug = ?, game = ?, category_id = ?, summary = ?, content = ?, thumbnail = ?, author_name = ?, status = ?, published_at = ?
    WHERE id = ?
');
$upd->execute([
    $title,
    $slug,
    $game,
    $categoryId,
    $summary,
    $content,
    $thumbnail !== '' ? $thumbnail : null,
    $authorName,
    $status,
    $publishedAt,
    $id
]);

$isPublishing = ($existing['status'] !== 'published' && $status === 'published');
log_activity(
    $admin['id'],
    ($isPublishing ? 'Menerbitkan artikel: "' : 'Mengedit artikel: "') . $title . '"',
    $isPublishing ? 'Admin menerbitkan artikel' : 'Admin mengedit artikel',
    $title,
    ($isPublishing ? 'Artikel dipublikasikan dari draft/pending ke halaman utama.' : 'Konten/metadata artikel diperbarui (status: ' . $status . ').'),
    'Berhasil'
);

respond(200, [
    'message' => $isPublishing ? 'Artikel berhasil diterbitkan ke halaman utama.' : 'Perubahan artikel berhasil disimpan.',
    'article' => [
        'id' => $id,
        'title' => $title,
        'slug' => $slug,
        'status' => $status,
        'published_at' => $publishedAt,
    ]
]);
