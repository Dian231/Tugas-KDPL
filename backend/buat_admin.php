<?php
require_once __DIR__ . '/helpers.php';

$email = 'admin@esportwiki.test';
$pass  = 'Admin12345';

$stmt = db()->prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, "admin")');
$stmt->execute(['Admin', $email, password_hash($pass, PASSWORD_DEFAULT)]);
echo "Admin dibuat: $email / $pass";