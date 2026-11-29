<?php
// Publik: daftar kategori artikel dari database MySQL
require_once __DIR__ . '/helpers.php';

$db = db();
ensure_articles_content_schema($db);

$categories = $db->query('SELECT id, name, slug FROM categories ORDER BY name ASC')->fetchAll();
respond(200, ['categories' => $categories]);
