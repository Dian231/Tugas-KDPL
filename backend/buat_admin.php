<?php
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Forbidden. CLI only.']);
    exit;
}

require_once __DIR__ . '/helpers.php';

$email = strtolower(trim((string)($argv[1] ?? getenv('ADMIN_EMAIL') ?: '')));
$pass  = (string)($argv[2] ?? getenv('ADMIN_PASSWORD') ?: '');
$name  = trim((string)($argv[3] ?? 'Admin'));

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($pass) < 10) {
    fwrite(STDERR, "Usage: php buat_admin.php <email> <password_min_10_chars> [name]\n");
    exit(1);
}

$stmt = db()->prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, "admin")');
$stmt->execute([$name, $email, password_hash($pass, PASSWORD_DEFAULT)]);
echo "Admin berhasil dibuat: $email\n";
