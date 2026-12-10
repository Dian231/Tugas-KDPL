<?php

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
$maxBytes = 2 * 1024 * 1024;
if ($file['size'] > $maxBytes) {
    respond(400, ['error' => 'Ukuran gambar maksimal 2 MB.']);
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($file['tmp_name']);
$allowedMimes = allowed_image_mimes();

if (!isset($allowedMimes[$mime]) || @getimagesize($file['tmp_name']) === false) {
    respond(400, ['error' => 'Format gambar harus file gambar valid (JPG, PNG, WEBP, atau GIF).']);
}

// Gunakan Cloudinary jika sudah dikonfigurasi di environment (direkomendasikan untuk production)
if (cloudinary_config() !== null) {
    try {
        $cloudinaryUrl = upload_image_to_cloudinary($file['tmp_name'], $mime);
        respond(201, [
            'message' => 'Thumbnail berhasil diunggah.',
            'url' => $cloudinaryUrl,
            'storage' => 'cloudinary',
        ]);
    } catch (Throwable $e) {
        respond(500, ['error' => $e->getMessage()]);
    }
}

// Fallback penyimpanan lokal untuk pengembangan (XAMPP)
$uploadDir = __DIR__ . '/uploads/thumbnails';
if (!is_dir($uploadDir) && !@mkdir($uploadDir, 0755, true)) {
    respond(500, ['error' => 'Penyimpanan gambar permanen (Cloudinary) belum dikonfigurasi di server.']);
}

if (!is_writable($uploadDir)) {
    respond(500, ['error' => 'Direktori upload server tidak dapat ditulis. Konfigurasikan Cloudinary untuk penyimpanan permanen.']);
}

$ext = $allowedMimes[$mime];
$filename = 'thumb_' . date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
$destPath = $uploadDir . '/' . $filename;

if (!@move_uploaded_file($file['tmp_name'], $destPath)) {
    respond(500, ['error' => 'Gagal menyimpan file gambar di server.']);
}

$publicUrl = '/api/uploads/thumbnails/' . $filename;

respond(201, [
    'message' => 'Thumbnail berhasil diunggah.',
    'url' => $publicUrl,
    'storage' => 'local',
]);
