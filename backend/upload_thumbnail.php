<?php

require_once __DIR__ . '/helpers.php';
require_post_method();
$admin = require_role('admin');
verify_csrf();

if (empty($_FILES['thumbnail']) || $_FILES['thumbnail']['error'] !== UPLOAD_ERR_OK) {
    $errCode = $_FILES['thumbnail']['error'] ?? UPLOAD_ERR_NO_FILE;
    if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
        respond(400, ['error' => 'Ukuran gambar maksimal 2 MB.']);
    }
    respond(400, ['error' => 'File thumbnail gagal diunggah atau tidak ditemukan.']);
}

$file = $_FILES['thumbnail'];
$maxBytes = 2 * 1024 * 1024;
if ((int)$file['size'] > $maxBytes || (int)$file['size'] <= 0) {
    respond(400, ['error' => 'Ukuran gambar maksimal 2 MB.']);
}

$tmpPath = (string)$file['tmp_name'];
$origName = (string)($file['name'] ?? '');
$origExt = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
$allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = (string)$finfo->file($tmpPath);
$allowedMimes = allowed_image_mimes();

// Periksa magic bytes / signature file sebenarnya + deteksi polyglot/script berbahaya
$head = file_get_contents($tmpPath, false, null, 0, 16) ?: '';
$magicOk = false;
if ($mime === 'image/png' && str_starts_with($head, "\x89PNG\r\n\x1a\n")) {
    $magicOk = true;
} elseif ($mime === 'image/jpeg' && str_starts_with($head, "\xFF\xD8\xFF")) {
    $magicOk = true;
} elseif ($mime === 'image/gif' && (str_starts_with($head, 'GIF87a') || str_starts_with($head, 'GIF89a'))) {
    $magicOk = true;
} elseif ($mime === 'image/webp' && strlen($head) >= 12 && substr($head, 0, 4) === 'RIFF' && substr($head, 8, 4) === 'WEBP') {
    $magicOk = true;
}

$rawContent = file_get_contents($tmpPath) ?: '';
$hasDangerousPayload = (bool)preg_match('/(<\?php|<\?=|<script\b)/i', $rawContent);
$imgInfo = @getimagesize($tmpPath);

if (!isset($allowedMimes[$mime]) || !in_array($origExt, $allowedExts, true) || !$magicOk || $hasDangerousPayload || $imgInfo === false) {
    log_security_event(
        'malicious_upload',
        'high',
        (int)$admin['id'],
        $admin['email'] ?? null,
        "Upload file ditolak: file tidak valid atau terindikasi berbahaya (mime: $mime, ext: $origExt).",
        '/api/upload_thumbnail.php',
        'Blocked',
        $admin['name'] ?? null
    );
    respond(422, ['error' => 'File tidak valid atau berbahaya. Hanya gambar JPG, JPEG, PNG, WEBP, atau GIF yang diperbolehkan.']);
}

// Gunakan Cloudinary jika sudah dikonfigurasi di environment (direkomendasikan untuk production)
if (cloudinary_config() !== null) {
    try {
        $cloudinaryUrl = upload_image_to_cloudinary($tmpPath, $mime);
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
$filename = 'thumb_' . date('Ymd_His') . '_' . bin2hex(random_bytes(8)) . '.' . $ext;
$destPath = $uploadDir . '/' . $filename;

if (!@move_uploaded_file($tmpPath, $destPath)) {
    respond(500, ['error' => 'Gagal menyimpan file gambar di server.']);
}

$publicUrl = '/api/uploads/thumbnails/' . $filename;

respond(201, [
    'message' => 'Thumbnail berhasil diunggah.',
    'url' => $publicUrl,
    'storage' => 'local',
]);
