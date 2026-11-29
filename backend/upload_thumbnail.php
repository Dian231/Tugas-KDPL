<?php
// Admin only: Upload and validate article thumbnail image
require_once __DIR__ . '/helpers.php';
$admin = require_role('admin');
verify_csrf();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, ['error' => 'Method tidak diizinkan.']);
}

if (empty($_FILES['thumbnail']) || $_FILES['thumbnail']['error'] !== UPLOAD_ERR_OK) {
    respond(400, ['error' => 'File thumbnail gagal diunggah atau tidak ditemukan.']);
}

$file = $_FILES['thumbnail'];
$maxBytes = 2 * 1024 * 1024; // 2 MB
if ($file['size'] > $maxBytes) {
    respond(400, ['error' => 'Ukuran gambar maksimal 2 MB.']);
}

// Validate actual MIME type using finfo
$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($file['tmp_name']);
$allowedMimes = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
    'image/gif' => 'gif',
];

if (!isset($allowedMimes[$mime])) {
    respond(400, ['error' => 'Format gambar harus JPG, PNG, WEBP, atau GIF.']);
}

$uploadDir = __DIR__ . '/uploads/thumbnails';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$ext = $allowedMimes[$mime];
$filename = 'thumb_' . date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
$destPath = $uploadDir . '/' . $filename;

if (!move_uploaded_file($file['tmp_name'], $destPath)) {
    respond(500, ['error' => 'Gagal menyimpan file gambar di server.']);
}

// URL proxied via Vite (/api -> /Tugas-KDPL/backend)
$publicUrl = '/api/uploads/thumbnails/' . $filename;

respond(201, [
    'message' => 'Thumbnail berhasil diunggah.',
    'url' => $publicUrl,
]);
