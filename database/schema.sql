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

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(120) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS articles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NULL,
  game VARCHAR(80) NOT NULL,
  category_id INT NULL,
  summary TEXT NOT NULL,
  content LONGTEXT NULL,
  thumbnail VARCHAR(1000) NULL,
  user_id INT NULL DEFAULT NULL,
  author_name VARCHAR(120) NULL,
  status ENUM('draft','pending','published','rejected') NOT NULL DEFAULT 'published',
  edit_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  published_at TIMESTAMP NULL DEFAULT NULL,
  CONSTRAINT fk_user_article FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS article_updates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  article_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  game VARCHAR(80) NOT NULL,
  summary TEXT NOT NULL,
  content LONGTEXT NULL,
  user_id INT NOT NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_update_article FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE,
  CONSTRAINT fk_update_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activity_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  activity_type VARCHAR(100) NULL,
  article_title VARCHAR(255) NULL,
  details TEXT NULL,
  status VARCHAR(50) DEFAULT 'Berhasil',
  action VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_log_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS page_views (
  id INT AUTO_INCREMENT PRIMARY KEY,
  visitor_id VARCHAR(64) NOT NULL,
  page_url VARCHAR(255) NOT NULL,
  page_title VARCHAR(150) NULL,
  user_id INT NULL,
  user_role VARCHAR(50) DEFAULT 'guest',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_created (created_at),
  INDEX idx_visitor (visitor_id),
  INDEX idx_page (page_url)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS login_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  email VARCHAR(150) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'visitor',
  status ENUM('success', 'failed') NOT NULL,
  ip_address VARCHAR(45) NULL,
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_created (created_at),
  INDEX idx_status (status),
  INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO categories (name, slug) VALUES
('Mobile Legends', 'mobile-legends'),
('Valorant', 'valorant'),
('Dota 2', 'dota-2'),
('Counter-Strike 2', 'counter-strike-2'),
('PUBG Mobile', 'pubg-mobile'),
('League of Legends', 'league-of-legends'),
('Turnamen', 'turnamen'),
('Berita Esports', 'berita-esports');

INSERT INTO articles (title, slug, game, summary, status, published_at) VALUES
('Sejarah Mobile Legends: M-Series', 'sejarah-mobile-legends-m-series', 'Mobile Legends', 'Ringkasan perjalanan turnamen dunia M-Series dari tahun ke tahun.', 'published', NOW()),
('Mengenal Valorant Champions Tour', 'mengenal-valorant-champions-tour', 'Valorant', 'Format kompetisi, tim peserta, dan juara dari masa ke masa.', 'published', NOW()),
('Peta Dota 2: The International', 'peta-dota-2-the-international', 'Dota 2', 'Sejarah The International dan perubahan format hadiahnya.', 'published', NOW());

CREATE TABLE IF NOT EXISTS security_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_type VARCHAR(100) NOT NULL,
  severity ENUM('info','warning','critical') NOT NULL DEFAULT 'info',
  user_id INT NULL,
  user_email VARCHAR(150) NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(300) NULL,
  details TEXT NULL,
  endpoint VARCHAR(255) NULL,
  status ENUM('open','handled') NOT NULL DEFAULT 'open',
  handled_by INT NULL,
  handled_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_created (created_at),
  INDEX idx_severity (severity),
  INDEX idx_status (status),
  INDEX idx_event_type (event_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS tournaments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  external_id VARCHAR(80) NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NULL,
  game VARCHAR(80) NOT NULL,
  tier VARCHAR(30) NULL,
  region VARCHAR(60) NULL,
  prize_pool VARCHAR(100) NULL,
  logo_url VARCHAR(500) NULL,
  begin_at DATETIME NULL,
  end_at DATETIME NULL,
  status ENUM('upcoming','running','completed') NOT NULL DEFAULT 'upcoming',
  source VARCHAR(40) NOT NULL DEFAULT 'pandascore',
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tourn_game_status (game, status),
  INDEX idx_tourn_begin (begin_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS teams (
  id INT AUTO_INCREMENT PRIMARY KEY,
  external_id VARCHAR(80) NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  short_name VARCHAR(40) NULL,
  game VARCHAR(80) NOT NULL,
  region VARCHAR(60) NULL,
  logo_url VARCHAR(500) NULL,
  ranking_points INT NOT NULL DEFAULT 0,
  wins INT NOT NULL DEFAULT 0,
  losses INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_teams_game (game)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS matches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  external_id VARCHAR(80) NULL UNIQUE,
  tournament_id INT NULL,
  tournament_name VARCHAR(200) NOT NULL,
  game VARCHAR(80) NOT NULL,
  team_a VARCHAR(120) NOT NULL,
  team_a_logo VARCHAR(500) NULL,
  team_b VARCHAR(120) NOT NULL,
  team_b_logo VARCHAR(500) NULL,
  score_a INT NOT NULL DEFAULT 0,
  score_b INT NOT NULL DEFAULT 0,
  winner VARCHAR(120) NULL,
  best_of TINYINT NULL,
  stream_url VARCHAR(500) NULL,
  match_time DATETIME NOT NULL,
  status ENUM('upcoming','live','completed') NOT NULL DEFAULT 'upcoming',
  last_synced_at TIMESTAMP NULL DEFAULT NULL,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_matches_status_time (status, match_time),
  INDEX idx_matches_game (game)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS esports_sync_state (
  sync_key VARCHAR(80) PRIMARY KEY,
  last_synced_at DATETIME NULL,
  next_allowed_at DATETIME NULL,
  last_status VARCHAR(30) NOT NULL DEFAULT 'idle',
  rate_limit_remaining INT NULL,
  last_error VARCHAR(255) NULL,
  payload_json MEDIUMTEXT NULL,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS esports_sync_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sync_type VARCHAR(60) NOT NULL,
  status ENUM('success','skipped','rate_limited','error') NOT NULL DEFAULT 'success',
  items_fetched INT NOT NULL DEFAULT 0,
  items_upserted INT NOT NULL DEFAULT 0,
  duration_ms INT NOT NULL DEFAULT 0,
  http_status INT NULL,
  message VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sync_logs_created (created_at),
  INDEX idx_sync_logs_type (sync_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
