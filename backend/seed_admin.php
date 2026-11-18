<?php
// Jalankan SEKALI lewat terminal:  php seed_admin.php
require_once __DIR__ . '/helpers.php';

$email = 'admin@esportwiki.test';
$pass  = 'adminwiki123456';  

$stmt = db()->prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, "admin")');
$stmt->execute(['Admin', $email, password_hash($pass, PASSWORD_DEFAULT)]);
echo "Admin dibuat: $email\n";
