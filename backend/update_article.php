<?php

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

$title = sanitize_text_input((string)($input['title'] ?? $existing['title']), 200);
$rawSlug = sanitize_text_input((string)($input['slug'] ?? $existing['slug'] ?? $title), 220);
$categoryId = isset($input['category_id']) && $input['category_id'] !== '' ? (int)$input['category_id'] : $existing['category_id'];
$game = sanitize_text_input((string)($input['game'] ?? $existing['game']), 80);
$authorName = sanitize_text_input((string)($input['author_name'] ?? $existing['author_name'] ?? $admin['name']), 120);
$thumbnail = array_key_exists('thumbnail', $input) ? trim((string)$input['thumbnail']) : ($existing['thumbnail'] ?? '');
$summary = sanitize_text_input((string)($input['summary'] ?? ($input['excerpt'] ?? $existing['summary'])), 1000);
$rawContent = array_key_exists('content', $input) ? (string)$input['content'] : ($existing['content'] ?? '');
$status = trim((string)($input['status'] ?? $existing['status']));

if (!in_array($status, ['draft', 'pending', 'published', 'rejected'], true)) {
    $status = $existing['status'];
}

if ($title === '') {
    respond(400, ['error' => 'Judul artikel wajib diisi.']);
}

$content = sanitize_html($rawContent);
audit_prompt_injection_pattern($title . "\n" . $summary . "\n" . $content, 'update_article');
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

$newThumb = $thumbnail !== '' ? $thumbnail : null;
$oldThumb = ($existing['thumbnail'] ?? '') !== '' ? $existing['thumbnail'] : null;
$hasContentChanges = (
    $title !== (string)$existing['title'] ||
    $slug !== (string)$existing['slug'] ||
    $game !== (string)$existing['game'] ||
    (int)($categoryId ?? 0) !== (int)($existing['category_id'] ?? 0) ||
    $summary !== (string)$existing['summary'] ||
    $content !== (string)($existing['content'] ?? '') ||
    $newThumb !== $oldThumb ||
    $authorName !== (string)($existing['author_name'] ?? '')
);
$editIncrement = $hasContentChanges ? 1 : 0;
$newEditCount = (int)($existing['edit_count'] ?? 0) + $editIncrement;

$upd = $db->prepare('
    UPDATE articles
    SET title = ?, slug = ?, game = ?, category_id = ?, summary = ?, content = ?, thumbnail = ?, author_name = ?, status = ?, published_at = ?, edit_count = edit_count + ?
    WHERE id = ?
');
$upd->execute([
    $title,
    $slug,
    $game,
    $categoryId,
    $summary,
    $content,
    $newThumb,
    $authorName,
    $status,
    $publishedAt,
    $editIncrement,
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

log_security_event(
    'admin_article_update',
    'low',
    (int)$admin['id'],
    $admin['email'] ?? null,
    "Admin memperbarui artikel #$id ('$title', status: $status).",
    '/api/update_article.php',
    'Success',
    $admin['name'] ?? null
);

respond(200, [
    'message' => $isPublishing ? 'Artikel berhasil diterbitkan ke halaman utama.' : 'Perubahan artikel berhasil disimpan.',
    'article' => [
        'id' => $id,
        'title' => $title,
        'slug' => $slug,
        'status' => $status,
        'published_at' => $publishedAt,
        'edit_count' => $newEditCount,
    ]
]);
