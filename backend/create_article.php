<?php

require_once __DIR__ . '/helpers.php';
$admin = require_role('admin');
verify_csrf();

$input = json_input();
$title = sanitize_text_input((string)($input['title'] ?? ''), 200);
$rawSlug = sanitize_text_input((string)($input['slug'] ?? ''), 220);
$categoryId = isset($input['category_id']) && $input['category_id'] !== '' ? (int)$input['category_id'] : null;
$game = sanitize_text_input((string)($input['game'] ?? ''), 80);
$authorName = sanitize_text_input((string)($input['author_name'] ?? $admin['name'] ?? 'Admin'), 120);
$thumbnail = trim((string)($input['thumbnail'] ?? ''));
$summary = sanitize_text_input((string)($input['summary'] ?? ($input['excerpt'] ?? '')), 1000);
$rawContent = (string)($input['content'] ?? '');
$status = trim((string)($input['status'] ?? 'published'));

if (!in_array($status, ['draft', 'pending', 'published'], true)) {
    $status = 'draft';
}

if ($title === '') {
    respond(400, ['error' => 'Judul artikel wajib diisi.']);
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

if ($thumbnail !== '' && !preg_match('#^(https?://|/api/uploads/|uploads/)#i', $thumbnail)) {
    respond(400, ['error' => 'URL thumbnail tidak valid.']);
}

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
