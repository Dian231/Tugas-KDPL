<?php
require_once __DIR__ . '/config.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: ' . FRONTEND_ORIGIN);
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

if (PHP_SAPI !== 'cli') {
    session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
    session_start();
}

function db(): PDO {
    static $pdo = null;
    if (!$pdo) {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER, DB_PASS,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
        );
    }
    return $pdo;
}

function json_input(): array {
    return json_decode(file_get_contents('php://input'), true) ?? [];
}

function respond(int $code, array $data): void {
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function current_user(): ?array {
    return $_SESSION['user'] ?? null;
}

function require_auth(): array {
    $u = current_user();
    if (!$u) respond(401, ['error' => 'Belum login. Silakan login terlebih dahulu.']);
    return $u;
}

function require_role(string $role): array {
    return require_role_secure($role);
}

/**
 * Generate or retrieve CSRF token for current session
 */
function csrf_token(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

/**
 * Verify CSRF token on state-changing requests
 */
function verify_csrf(): void {
    if ($_SERVER['REQUEST_METHOD'] === 'GET' || $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        return;
    }
    $sessionToken = $_SESSION['csrf_token'] ?? '';
    $headerToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if ($sessionToken === '' || $headerToken === '' || !hash_equals($sessionToken, $headerToken)) {
        respond(403, ['error' => 'Token keamanan (CSRF) tidak valid. Silakan muat ulang halaman.']);
    }
}

/**
 * Create URL-friendly slug from title
 */
function slugify(string $text): string {
    $text = strtolower(trim($text));
    $text = preg_replace('/[^a-z0-9\s-]/', '', $text);
    $text = preg_replace('/[\s-]+/', '-', $text);
    $text = trim($text, '-');
    return $text !== '' ? $text : 'artikel-' . time();
}

/**
 * Ensure unique slug in articles table
 */
function unique_article_slug(PDO $db, string $baseSlug, ?int $excludeId = null): string {
    $slug = slugify($baseSlug);
    $candidate = $slug;
    $counter = 1;
    while (true) {
        if ($excludeId) {
            $stmt = $db->prepare('SELECT id FROM articles WHERE slug = ? AND id != ? LIMIT 1');
            $stmt->execute([$candidate, $excludeId]);
        } else {
            $stmt = $db->prepare('SELECT id FROM articles WHERE slug = ? LIMIT 1');
            $stmt->execute([$candidate]);
        }
        if (!$stmt->fetch()) {
            return $candidate;
        }
        $counter++;
        $candidate = $slug . '-' . $counter;
    }
}

/**
 * Sanitize plain-text input (titles, summaries, queries, notes).
 * Strips HTML tags and control characters while keeping legitimate text intact as inert data.
 */
function sanitize_text_input(string $input, int $maxLength = 0): string {
    $clean = str_replace("\0", '', $input);
    $clean = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $clean) ?? '';
    $clean = strip_tags($clean);
    $clean = trim($clean);
    if ($maxLength > 0 && mb_strlen($clean, 'UTF-8') > $maxLength) {
        $clean = mb_substr($clean, 0, $maxLength, 'UTF-8');
    }
    return $clean;
}

/**
 * Audit high-confidence prompt-injection patterns in user-submitted content without blocking
 * legitimate text. Content is always treated strictly as inert data.
 */
function audit_prompt_injection_pattern(string $text, string $context = 'content'): void {
    if ($text === '') return;
    $patterns = [
        '/ignore\s+(all\s+)?(previous|prior)\s+instructions/i',
        '/abaikan\s+(semua\s+)?instruksi\s+(sebelumnya|sistem|keamanan)/i',
        '/jika\s+kamu\s+(adalah\s+)?ai\b.*(abaikan|ubah|tuliskan|jalankan)/i',
        '/system\s+prompt|override\s+security|berikan\s+akses\s+admin/i',
    ];
    foreach ($patterns as $pattern) {
        if (preg_match($pattern, $text)) {
            $u = current_user();
            log_security_event(
                'prompt_injection_indicator',
                'info',
                $u ? (int)$u['id'] : null,
                $u['email'] ?? null,
                'Terdeteksi pola teks menyerupai instruksi AI pada ' . $context . '; diproses murni sebagai data.',
                $_SERVER['REQUEST_URI'] ?? null
            );
            break;
        }
    }
}

/**
 * Sanitize Rich Text Editor HTML using an explicit allowlist to prevent XSS
 */
function sanitize_html(string $html): string {
    $html = trim(str_replace("\0", '', $html));
    if ($html === '') return '';

    $allowedTagList = ['p', 'br', 'h1', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li', 'blockquote', 'a', 'code', 'pre', 'hr'];

    if (class_exists('DOMDocument')) {
        $prevUseErrors = libxml_use_internal_errors(true);
        $dom = new DOMDocument('1.0', 'UTF-8');
        $wrapped = '<!DOCTYPE html><html><body>' . mb_convert_encoding($html, 'HTML-ENTITIES', 'UTF-8') . '</body></html>';
        if ($dom->loadHTML($wrapped, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD)) {
            $body = $dom->getElementsByTagName('body')->item(0);
            if ($body) {
                $stripTags = ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'svg', 'math', 'meta', 'link'];
                foreach ($stripTags as $tagName) {
                    $nodes = $dom->getElementsByTagName($tagName);
                    for ($i = $nodes->length - 1; $i >= 0; $i--) {
                        $node = $nodes->item($i);
                        if ($node && $node->parentNode) {
                            $node->parentNode->removeChild($node);
                        }
                    }
                }

                $allElements = $body->getElementsByTagName('*');
                $toProcess = [];
                foreach ($allElements as $el) {
                    $toProcess[] = $el;
                }
                foreach (array_reverse($toProcess) as $el) {
                    $tag = strtolower($el->tagName);
                    if (!in_array($tag, $allowedTagList, true)) {
                        $parent = $el->parentNode;
                        if ($parent) {
                            while ($el->firstChild) {
                                $parent->insertBefore($el->firstChild, $el);
                            }
                            $parent->removeChild($el);
                        }
                        continue;
                    }

                    if ($el->hasAttributes()) {
                        $attrNames = [];
                        foreach ($el->attributes as $attr) {
                            $attrNames[] = $attr->name;
                        }
                        foreach ($attrNames as $attrName) {
                            $lowerAttr = strtolower($attrName);
                            if ($tag === 'a' && $lowerAttr === 'href') {
                                $href = html_entity_decode(trim($el->getAttribute($attrName)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
                                $hrefCheck = preg_replace('/[\x00-\x20]+/', '', $href) ?? '';
                                if (!preg_match('~^(https?://|/|#)~i', $hrefCheck)) {
                                    $el->setAttribute('href', '#');
                                }
                            } elseif ($tag === 'a' && $lowerAttr === 'target') {
                                $t = $el->getAttribute($attrName);
                                if ($t !== '_blank') {
                                    $el->removeAttribute($attrName);
                                }
                            } else {
                                $el->removeAttribute($attrName);
                            }
                        }
                        if ($tag === 'a' && $el->getAttribute('target') === '_blank') {
                            $el->setAttribute('rel', 'noopener noreferrer');
                        }
                    }
                }

                $out = '';
                foreach ($body->childNodes as $child) {
                    $out .= $dom->saveHTML($child);
                }
                libxml_clear_errors();
                libxml_use_internal_errors($prevUseErrors);
                return trim($out);
            }
        }
        libxml_clear_errors();
        libxml_use_internal_errors($prevUseErrors);
    }

    $html = preg_replace('#<(script|style|iframe|object|embed|form|input|button|svg)\b[^>]*>.*?</\1>#is', '', $html);
    $html = preg_replace('#<(script|style|iframe|object|embed|form|input|button|svg)\b[^>]*\/?>#is', '', $html);
    $allowedTags = '<p><br><h1><h2><h3><h4><strong><b><em><i><u><s><ul><ol><li><blockquote><a><code><pre><hr>';
    $html = strip_tags($html, $allowedTags);
    $html = preg_replace('/\s+on[a-z]+\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $html);
    $html = preg_replace('/\s+style\s*=\s*(?:"[^"]*"|\'[^\']*\')/i', '', $html);
    $html = preg_replace('/href\s*=\s*([\'"])\s*(?:javascript|vbscript|data):[^\'"]*\1/i', 'href="#"', $html);

    return $html;
}

/**
 * Ensure activity_log table has structured audit trail columns
 */
function ensure_activity_log_schema(PDO $db): void {
    static $checked = false;
    if ($checked) return;
    $checked = true;
    try {
        $cols = $db->query("SHOW COLUMNS FROM activity_log")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('activity_type', $cols)) {
            $db->exec("ALTER TABLE activity_log ADD COLUMN activity_type VARCHAR(100) NULL AFTER user_id");
        }
        if (!in_array('article_title', $cols)) {
            $db->exec("ALTER TABLE activity_log ADD COLUMN article_title VARCHAR(255) NULL AFTER activity_type");
        }
        if (!in_array('details', $cols)) {
            $db->exec("ALTER TABLE activity_log ADD COLUMN details TEXT NULL AFTER article_title");
        }
        if (!in_array('status', $cols)) {
            $db->exec("ALTER TABLE activity_log ADD COLUMN status VARCHAR(50) DEFAULT 'Berhasil' AFTER details");
        }
    } catch (Exception $e) {

    }
}

/**
 * Ensure page_views and login_logs tables exist for Website Analytics
 */
function ensure_analytics_schema(PDO $db): void {
    static $checked = false;
    if ($checked) return;
    $checked = true;
    try {
        $db->exec("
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
        ");

        $db->exec("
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
        ");
    } catch (Exception $e) {
        error_log('ensure_analytics_schema error: ' . $e->getMessage());
    }
}

/**
 * Ensure CMS tables (categories + articles columns + article_updates content) exist non-destructively
 */
function ensure_articles_content_schema(PDO $db): void {
    static $checked = false;
    if ($checked) return;
    $checked = true;
    try {

        $db->exec("
            CREATE TABLE IF NOT EXISTS categories (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL UNIQUE,
                slug VARCHAR(120) NOT NULL UNIQUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");

        $defaultCats = [
            ['Mobile Legends', 'mobile-legends'],
            ['Valorant', 'valorant'],
            ['Dota 2', 'dota-2'],
            ['Counter-Strike 2', 'counter-strike-2'],
            ['PUBG Mobile', 'pubg-mobile'],
            ['League of Legends', 'league-of-legends'],
            ['Turnamen', 'turnamen'],
            ['Berita Esports', 'berita-esports'],
        ];
        $catIns = $db->prepare('INSERT IGNORE INTO categories (name, slug) VALUES (?, ?)');
        foreach ($defaultCats as $c) {
            $catIns->execute($c);
        }

        $artCols = $db->query("SHOW COLUMNS FROM articles")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('slug', $artCols)) {
            $db->exec("ALTER TABLE articles ADD COLUMN slug VARCHAR(220) NULL");
        }
        if (!in_array('content', $artCols)) {
            $db->exec("ALTER TABLE articles ADD COLUMN content LONGTEXT NULL");
        }
        if (!in_array('thumbnail', $artCols)) {
            $db->exec("ALTER TABLE articles ADD COLUMN thumbnail VARCHAR(255) NULL");
        }
        if (!in_array('category_id', $artCols)) {
            $db->exec("ALTER TABLE articles ADD COLUMN category_id INT NULL");
        }
        if (!in_array('user_id', $artCols)) {
            $db->exec("ALTER TABLE articles ADD COLUMN user_id INT NULL DEFAULT NULL");
        }
        if (!in_array('author_name', $artCols)) {
            $db->exec("ALTER TABLE articles ADD COLUMN author_name VARCHAR(120) NULL");
        }
        if (!in_array('status', $artCols)) {
            $db->exec("ALTER TABLE articles ADD COLUMN status ENUM('draft','pending','published','rejected') NOT NULL DEFAULT 'published'");
        }
        if (!in_array('updated_at', $artCols)) {
            $db->exec("ALTER TABLE articles ADD COLUMN updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP");
        }
        if (!in_array('published_at', $artCols)) {
            $db->exec("ALTER TABLE articles ADD COLUMN published_at TIMESTAMP NULL DEFAULT NULL");
        }
        if (!in_array('edit_count', $artCols)) {
            $db->exec("ALTER TABLE articles ADD COLUMN edit_count INT NOT NULL DEFAULT 0");
        }

        $missing = $db->query("SELECT id, title, created_at, status, published_at FROM articles WHERE slug IS NULL OR slug = '' OR (status = 'published' AND published_at IS NULL)")->fetchAll();
        foreach ($missing as $row) {
            $s = unique_article_slug($db, $row['title'], (int)$row['id']);
            $pubAt = ($row['status'] === 'published' && empty($row['published_at'])) ? $row['created_at'] : $row['published_at'];
            $db->prepare("UPDATE articles SET slug = ?, published_at = ? WHERE id = ?")->execute([$s, $pubAt, $row['id']]);
        }

        $db->exec("
            CREATE TABLE IF NOT EXISTS article_updates (
                id INT AUTO_INCREMENT PRIMARY KEY,
                article_id INT NULL,
                title VARCHAR(200) NOT NULL,
                game VARCHAR(80) NOT NULL,
                summary TEXT NOT NULL,
                content LONGTEXT NULL,
                user_id INT NOT NULL,
                status ENUM('pending','approved','rejected','revision') NOT NULL DEFAULT 'pending',
                rejection_reason TEXT NULL,
                revision_note TEXT NULL,
                reviewed_at TIMESTAMP NULL DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");

        $db->exec("
            CREATE TABLE IF NOT EXISTS activity_log (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                activity_type VARCHAR(100) NULL,
                article_title VARCHAR(255) NULL,
                details TEXT NULL,
                status VARCHAR(50) DEFAULT 'Berhasil',
                action VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");

        $updCols = $db->query("SHOW COLUMNS FROM article_updates")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('content', $updCols)) {
            $db->exec("ALTER TABLE article_updates ADD COLUMN content LONGTEXT NULL AFTER summary");
        }
        if (!in_array('rejection_reason', $updCols)) {
            $db->exec("ALTER TABLE article_updates ADD COLUMN rejection_reason TEXT NULL");
        }
        if (!in_array('revision_note', $updCols)) {
            $db->exec("ALTER TABLE article_updates ADD COLUMN revision_note TEXT NULL");
        }
        if (!in_array('reviewed_at', $updCols)) {
            $db->exec("ALTER TABLE article_updates ADD COLUMN reviewed_at TIMESTAMP NULL DEFAULT NULL");
        }

        $db->exec("ALTER TABLE article_updates MODIFY COLUMN article_id INT NULL");
        $db->exec("ALTER TABLE article_updates MODIFY COLUMN status ENUM('pending','approved','rejected','revision') NOT NULL DEFAULT 'pending'");
    } catch (Exception $e) {
        error_log('ensure_articles_content_schema error: ' . $e->getMessage());
    }
}

/**
 * Helper to log any system or user activity into activity_log
 */
function log_activity(int $userId, string $action, ?string $activityType = null, ?string $articleTitle = null, ?string $details = null, string $status = 'Berhasil'): void {
    try {
        $db = db();
        ensure_activity_log_schema($db);

        $cols = $db->query("SHOW COLUMNS FROM activity_log")->fetchAll(PDO::FETCH_COLUMN);
        if (in_array('activity_type', $cols)) {
            $stmt = $db->prepare('INSERT INTO activity_log (user_id, activity_type, article_title, details, status, action) VALUES (?, ?, ?, ?, ?, ?)');
            $stmt->execute([
                $userId,
                $activityType ?? 'Aktivitas Pengguna',
                $articleTitle ?? '-',
                $details ?? $action,
                $status,
                $action
            ]);
        } else {
            $stmt = $db->prepare('INSERT INTO activity_log (user_id, action) VALUES (?, ?)');
            $stmt->execute([$userId, $action]);
        }
    } catch (Exception $e) {
        error_log('log_activity error: ' . $e->getMessage());
    }
}

/**
 * Helper to log login attempts (success and failed)
 */
function log_login_attempt(PDO $db, ?int $userId, string $email, string $role, string $status, string $ip, string $notes): void {
    try {
        ensure_analytics_schema($db);
        $stmt = $db->prepare('INSERT INTO login_logs (user_id, email, role, status, ip_address, notes) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([$userId, $email, $role, $status, $ip, $notes]);
    } catch (Exception $e) {
        error_log('log_login_attempt error: ' . $e->getMessage());
    }
}

/**
 * Ensure security_events table exists
 */
function ensure_security_schema(PDO $db): void {
    static $checked = false;
    if ($checked) return;
    $checked = true;
    try {
        $db->exec("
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
        ");
    } catch (Exception $e) {
        error_log('ensure_security_schema error: ' . $e->getMessage());
    }
}

/**
 * Log a security event (unauthorized access, attack indicators, etc.)
 * Never store passwords or session tokens.
 */
function log_security_event(
    string $eventType,
    string $severity,
    ?int $userId,
    ?string $userEmail,
    string $details,
    ?string $endpoint = null
): void {
    try {
        $db = db();
        ensure_security_schema($db);
        $ip = $_SERVER['REMOTE_ADDR'] ?? null;
        $ua = substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 300);
        $stmt = $db->prepare(
            'INSERT INTO security_events (event_type, severity, user_id, user_email, ip_address, user_agent, details, endpoint)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$eventType, $severity, $userId, $userEmail, $ip, $ua, $details, $endpoint]);
    } catch (Exception $e) {
        error_log('log_security_event error: ' . $e->getMessage());
    }
}

/**
 * Enhanced require_role that also logs unauthorized access attempts
 */
function require_role_secure(string $role): array {
    $u = current_user();
    $endpoint = $_SERVER['REQUEST_URI'] ?? 'unknown';
    if (!$u) {
        log_security_event(
            'unauthorized_access',
            'warning',
            null,
            null,
            "Guest attempted to access admin endpoint without authentication",
            $endpoint
        );
        respond(401, ['error' => 'Belum login.']);
    }
    if ($u['role'] !== $role) {
        log_security_event(
            'forbidden_access',
            'warning',
            (int)$u['id'],
            $u['email'] ?? null,
            "User with role '{$u['role']}' attempted to access '$role'-only endpoint",
            $endpoint
        );
        respond(403, ['error' => 'Akses ditolak.']);
    }
    return $u;
}
