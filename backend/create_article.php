<?php

require_once __DIR__ . '/helpers.php';
require_post_method();
$admin = require_role('admin');
verify_csrf();

$input = json_input();
$title = require_string_field($input, 'title', 'Judul artikel', 200, true);
$rawSlug = require_string_field($input, 'slug', 'Slug', 220, false);
$categoryId = isset($input['category_id']) && $input['category_id'] !== '' ? (int)$input['category_id'] : null;
$game = require_string_field($input, 'game', 'Game/Kategori', 80, false);
$authorName = require_string_field($input, 'author_name', 'Nama penulis', 120, false);
if ($authorName === '') {
    $authorName = (string)($admin['name'] ?? 'Admin');
}
$thumbnail = (isset($input['thumbnail']) && is_string($input['thumbnail'])) ? trim($input['thumbnail']) : '';
$summary = require_string_field($input, 'summary', 'Ringkasan artikel', 2000, false);
if ($summary === '' && isset($input['excerpt'])) {
    $summary = require_string_field($input, 'excerpt', 'Ringkasan artikel', 2000, false);
}
if (isset($input['content']) && !is_string($input['content'])) {
    respond(422, ['error' => 'Isi artikel harus berupa teks.']);
}
$rawContent = (string)($input['content'] ?? '');
$status = is_string($input['status'] ?? 'published') ? trim((string)($input['status'] ?? 'published')) : 'published';

if (!in_array($status, ['draft', 'pending', 'published'], true)) {
    $status = 'draft';
}

$content = sanitize_html($rawContent);
audit_prompt_injection_pattern($title . "\n" . $summary . "\n" . $content, 'create_article');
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

$thumbnail = validate_and_resolve_thumbnail($thumbnail);

$db = db();
ensure_articles_content_schema($db);

if ($categoryId !== null) {
    $cStmt = $db->prepare('SELECT id, name FROM categories WHERE id = ? LIMIT 1');
    $cStmt->execute([$categoryId]);
    $cat = $cStmt->fetch();
    if ($cat) {
        $game = $cat['name'];
    } else {
        $categoryId = null;
    }
} elseif ($game !== '') {
    $cStmt = $db->prepare('SELECT id, name FROM categories WHERE name = ? OR slug = ? LIMIT 1');
    $cStmt->execute([$game, slugify($game)]);
    $cat = $cStmt->fetch();
    if ($cat) {
        $categoryId = (int)$cat['id'];
        $game = $cat['name'];
    }
}

if ($game === '') {
    respond(400, ['error' => 'Kategori artikel wajib dipilih.']);
}

$slug = unique_article_slug($db, $rawSlug !== '' ? $rawSlug : $title);
$publishedAt = ($status === 'published') ? date('Y-m-d H:i:s') : null;

$stmt = $db->prepare('
    INSERT INTO articles (title, slug, game, category_id, summary, content, thumbnail, user_id, author_name, status, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
');
$stmt->execute([
    $title,
    $slug,
    $game,
    $categoryId,
    $summary,
    $content,
    $thumbnail !== '' ? $thumbnail : null,
    $admin['id'],
    $authorName !== '' ? $authorName : $admin['name'],
    $status,
    $publishedAt
]);
$newArticleId = (int)$db->lastInsertId();

if ($status === 'published') {
    log_activity(
        $admin['id'],
        'Menerbitkan artikel baru: "' . $title . '"',
        'Admin menerbitkan artikel',
        $title,
        'Artikel baru pada kategori ' . $game . ' berhasil dibuat dan diterbitkan ke halaman utama.',
        'Berhasil'
    );
    $msg = 'Artikel berhasil diterbitkan dan langsung muncul di halaman utama.';
} else {
    log_activity(
        $admin['id'],
        'Menyimpan draft artikel: "' . $title . '"',
        'Penulis membuat artikel',
        $title,
        'Artikel disimpan sebagai draft pada kategori ' . $game . '.',
        'Berhasil'
    );
    $msg = 'Artikel berhasil disimpan sebagai draft.';
}

log_security_event(
    'admin_article_create',
    'low',
    (int)$admin['id'],
    $admin['email'] ?? null,
    "Admin membuat artikel #$newArticleId ('$title', status: $status).",
    '/api/create_article.php',
    'Success',
    $admin['name'] ?? null
);

respond(201, [
    'message' => $msg,
    'article' => [
        'id' => $newArticleId,
        'title' => $title,
        'slug' => $slug,
        'game' => $game,
        'status' => $status,
        'published_at' => $publishedAt,
    ]
]);
