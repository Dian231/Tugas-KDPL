CREATE DATABASE IF NOT EXISTS esport_wiki CHARACTER SET utf8mb4;
USE esport_wiki;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','visitor') NOT NULL DEFAULT 'visitor',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS articles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  game VARCHAR(80) NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO articles (title, game, summary) VALUES
('Sejarah Mobile Legends: M-Series', 'Mobile Legends', 'Ringkasan perjalanan turnamen dunia M-Series dari tahun ke tahun.'),
('Mengenal Valorant Champions Tour', 'Valorant', 'Format kompetisi, tim peserta, dan juara dari masa ke masa.'),
('Peta Dota 2: The International', 'Dota 2', 'Sejarah The International dan perubahan format hadiahnya.');
