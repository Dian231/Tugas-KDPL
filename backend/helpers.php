<?php
require_once __DIR__ . '/config.php';

header_remove('X-Powered-By');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
header('Permissions-Policy: geolocation=(), microphone=(), camera=()');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Vary: Origin');

$allowedCorsOrigins = [
    'https://wikiarena-ten.vercel.app',
    'http://localhost:5173',
];
if (defined('FRONTEND_ORIGIN') && FRONTEND_ORIGIN !== '' && FRONTEND_ORIGIN !== '*' && !in_array(FRONTEND_ORIGIN, $allowedCorsOrigins, true)) {
    $allowedCorsOrigins[] = FRONTEND_ORIGIN;
}
$reqOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($reqOrigin !== '' && in_array($reqOrigin, $allowedCorsOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $reqOrigin);
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token, X-Tab-Id');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

if (PHP_SAPI !== 'cli') {
    set_exception_handler(static function (Throwable $e): void {
        error_log('Unhandled exception: ' . $e->getMessage());
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
        }
        echo json_encode(['error' => 'Terjadi kesalahan internal server.']);
        exit;
    });

    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443)
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    if ($isHttps) {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
    }
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'secure' => $isHttps,
        'samesite' => 'Strict',
    ]);
    session_start();

    $sessionIdleTimeout = 1800;
    if (!isset($_SESSION['tab_sessions']) || !is_array($_SESSION['tab_sessions'])) {
        $_SESSION['tab_sessions'] = [];
    }
    if (!isset($_SESSION['tab_expired_notices']) || !is_array($_SESSION['tab_expired_notices'])) {
        $_SESSION['tab_expired_notices'] = [];
    }

    $reqTabId = current_tab_id();
    $nowTs = time();
    foreach ($_SESSION['tab_sessions'] as $tId => $tData) {
        $lastAct = (int)($tData['last_activity'] ?? 0);
        if ($lastAct > 0 && ($nowTs - $lastAct) > $sessionIdleTimeout) {
            $expiredUser = $tData['user'] ?? [];
            unset($_SESSION['tab_sessions'][$tId]);
            if ($reqTabId !== null && hash_equals((string)$tId, $reqTabId)) {
                $_SESSION['tab_expired_notices'][$reqTabId] = true;
            }
            log_security_event(
                'session_expired',
                'medium',
                isset($expiredUser['id']) ? (int)$expiredUser['id'] : null,
                $expiredUser['email'] ?? null,
                'Sesi tab pengguna kedaluwarsa karena tidak aktif lebih dari 30 menit.',
                $_SERVER['REQUEST_URI'] ?? null,
                'Blocked',
                $expiredUser['name'] ?? null
            );
        }
    }

    if ($reqTabId !== null && isset($_SESSION['tab_sessions'][$reqTabId])) {
        $_SESSION['tab_sessions'][$reqTabId]['last_activity'] = $nowTs;
    }
}

function db(): PDO {
    static $pdo = null;
    if (!$pdo) {
        $port = defined('DB_PORT') ? DB_PORT : '3306';
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';port=' . $port . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER, DB_PASS,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
        );
    }
    return $pdo;
}

function json_input(int $maxBytes = 1048576): array {
    $contentLength = isset($_SERVER['CONTENT_LENGTH']) ? (int)$_SERVER['CONTENT_LENGTH'] : 0;
    if ($contentLength > $maxBytes) {
        respond(413, ['error' => 'Ukuran request body melebihi batas maksimal 1 MB.']);
    }
    $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
    if ($raw === false) {
        return [];
    }
    if (strlen($raw) > $maxBytes) {
        respond(413, ['error' => 'Ukuran request body melebihi batas maksimal 1 MB.']);
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function require_post_method(): void {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        respond(405, ['error' => 'Method tidak diizinkan.']);
    }
}

function require_string_field(array $input, string $key, string $label, int $maxLength = 0, bool $required = false): string {
    if (!array_key_exists($key, $input) || $input[$key] === null) {
        if ($required) {
            respond(422, ['error' => "$label wajib diisi."]);
        }
        return '';
    }
    if (!is_string($input[$key])) {
        respond(422, ['error' => "$label harus berupa teks."]);
    }
    $clean = sanitize_text_input($input[$key], 0);
    if ($required && $clean === '') {
        respond(422, ['error' => "$label wajib diisi."]);
    }
    if ($maxLength > 0 && mb_strlen($clean, 'UTF-8') > $maxLength) {
        respond(422, ['error' => "$label maksimal $maxLength karakter."]);
    }
    return $clean;
}

function respond(int $code, array $data): void {
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function current_tab_id(): ?string {
    $raw = trim((string)($_SERVER['HTTP_X_TAB_ID'] ?? ''));
    if ($raw === '' || !preg_match('/^[a-zA-Z0-9_-]{16,64}$/', $raw)) {
        return null;
    }
    return $raw;
}

function current_user(): ?array {
    $tabId = current_tab_id();
    if ($tabId === null) {
        return null;
    }
    $tab = $_SESSION['tab_sessions'][$tabId] ?? null;
    if (!is_array($tab) || empty($tab['user'])) {
        return null;
    }
    return $tab['user'];
}

function require_auth(): array {
    $u = current_user();
    if (!$u) {
        $endpoint = $_SERVER['REQUEST_URI'] ?? 'unknown';
        $hasCookie = !empty($_COOKIE[session_name()]);
        $tabId = current_tab_id();
        if ($tabId !== null && !empty($_SESSION['tab_expired_notices'][$tabId])) {
            unset($_SESSION['tab_expired_notices'][$tabId]);
            log_security_event('invalid_session', 'medium', null, null, 'Percobaan akses menggunakan sesi yang telah kedaluwarsa.', $endpoint, 'Blocked');
        } elseif ($hasCookie) {
            log_security_event('invalid_session', 'medium', null, null, 'Percobaan akses menggunakan token sesi tab atau cookie yang tidak valid.', $endpoint, 'Blocked');
        } else {
            log_security_event('unauthorized_access', 'medium', null, null, 'Guest mencoba mengakses endpoint yang memerlukan autentikasi.', $endpoint, 'Blocked');
        }
        respond(401, ['error' => 'Belum login. Silakan login terlebih dahulu.']);
    }
    return $u;
}

function require_role(string $role): array {
    return require_role_secure($role);
}

/**
 * Generate or retrieve CSRF token for current tab session
 */
function csrf_token(): string {
    $tabId = current_tab_id();
    if ($tabId === null || !isset($_SESSION['tab_sessions'][$tabId])) {
        return '';
    }
    if (empty($_SESSION['tab_sessions'][$tabId]['csrf_token'])) {
        $_SESSION['tab_sessions'][$tabId]['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['tab_sessions'][$tabId]['csrf_token'];
}

/**
 * Verify CSRF token on state-changing requests
 */
function verify_csrf(): void {
    if ($_SERVER['REQUEST_METHOD'] === 'GET' || $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        return;
    }
    $tabId = current_tab_id();
    $sessionToken = ($tabId !== null && isset($_SESSION['tab_sessions'][$tabId]['csrf_token']))
        ? (string)$_SESSION['tab_sessions'][$tabId]['csrf_token']
        : '';
    $headerToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if ($sessionToken === '' || $headerToken === '' || !hash_equals($sessionToken, $headerToken)) {
        $u = current_user();
        $endpoint = $_SERVER['REQUEST_URI'] ?? 'unknown';
        log_security_event(
            'csrf_failure',
            'high',
            $u ? (int)$u['id'] : null,
            $u['email'] ?? null,
            'Validasi token CSRF gagal pada request ' . ($_SERVER['REQUEST_METHOD'] ?? 'POST') . '.',
            $endpoint,
            'Blocked',
            $u['name'] ?? null
        );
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
            $db->exec("ALTER TABLE articles ADD COLUMN thumbnail VARCHAR(1000) NULL");
        } else {
            $thumbCol = $db->query("SHOW COLUMNS FROM articles LIKE 'thumbnail'")->fetch();
            if ($thumbCol && stripos((string)($thumbCol['Type'] ?? ''), 'varchar(255)') !== false) {
                $db->exec("ALTER TABLE articles MODIFY COLUMN thumbnail VARCHAR(1000) NULL");
            }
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
 * Sanitize text written into logs to prevent Log Injection (strip CR/LF/null/control chars).
 */
function sanitize_log_text(?string $val, int $maxLen = 300): ?string {
    if ($val === null) return null;
    $clean = str_replace(["\r", "\n", "\0"], ' ', $val);
    $clean = preg_replace('/[\x00-\x1F\x7F]/u', '', $clean) ?? '';
    $clean = trim($clean);
    if ($maxLen > 0 && mb_strlen($clean, 'UTF-8') > $maxLen) {
        $clean = mb_substr($clean, 0, $maxLen, 'UTF-8');
    }
    return $clean;
}

/**
 * Ensure security_events, security_alerts, and blocked_ips tables exist non-destructively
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
                threat_level ENUM('low','medium','high','critical') NOT NULL DEFAULT 'low',
                event_status ENUM('Success','Failed','Blocked','Suspicious') NOT NULL DEFAULT 'Success',
                user_id INT NULL,
                username VARCHAR(120) NULL,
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
                INDEX idx_threat (threat_level),
                INDEX idx_event_status (event_status),
                INDEX idx_status (status),
                INDEX idx_event_type (event_type),
                INDEX idx_ip (ip_address)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");

        $cols = $db->query("SHOW COLUMNS FROM security_events")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('username', $cols, true)) {
            $db->exec("ALTER TABLE security_events ADD COLUMN username VARCHAR(120) NULL AFTER user_id");
        }
        if (!in_array('threat_level', $cols, true)) {
            $db->exec("ALTER TABLE security_events ADD COLUMN threat_level ENUM('low','medium','high','critical') NOT NULL DEFAULT 'low' AFTER severity");
        }
        if (!in_array('event_status', $cols, true)) {
            $db->exec("ALTER TABLE security_events ADD COLUMN event_status ENUM('Success','Failed','Blocked','Suspicious') NOT NULL DEFAULT 'Success' AFTER threat_level");
        }

        $db->exec("
            CREATE TABLE IF NOT EXISTS security_alerts (
                id INT AUTO_INCREMENT PRIMARY KEY,
                alert_type VARCHAR(100) NOT NULL,
                title VARCHAR(200) NOT NULL,
                description TEXT NULL,
                threat_level ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
                ip_address VARCHAR(45) NULL,
                user_id INT NULL,
                username VARCHAR(150) NULL,
                status ENUM('open','acknowledged','resolved') NOT NULL DEFAULT 'open',
                resolved_by INT NULL,
                resolved_at TIMESTAMP NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_alert_created (created_at),
                INDEX idx_alert_threat (threat_level),
                INDEX idx_alert_status (status),
                INDEX idx_alert_ip (ip_address)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");

        $db->exec("
            CREATE TABLE IF NOT EXISTS blocked_ips (
                id INT AUTO_INCREMENT PRIMARY KEY,
                ip_address VARCHAR(45) NOT NULL,
                reason VARCHAR(255) NOT NULL,
                failed_attempts INT NOT NULL DEFAULT 0,
                blocked_until TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_blocked_ip (ip_address),
                INDEX idx_blocked_until (blocked_until)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");
    } catch (Exception $e) {
        error_log('ensure_security_schema error: ' . $e->getMessage());
    }
}

/**
 * Map normalized threat level (low|medium|high|critical) to legacy severity (info|warning|critical)
 */
function normalize_threat_and_severity(string $level): array {
    $l = strtolower(trim($level));
    if ($l === 'info') $l = 'low';
    if ($l === 'warning') $l = 'medium';
    if (!in_array($l, ['low', 'medium', 'high', 'critical'], true)) {
        $l = 'low';
    }
    $legacy = match ($l) {
        'critical' => 'critical',
        'high', 'medium' => 'warning',
        default => 'info',
    };
    return [$l, $legacy];
}

/**
 * Log a centralized security event (never store passwords, CSRF tokens, or session IDs).
 */
function log_security_event(
    string $eventType,
    string $threatOrSeverity,
    ?int $userId,
    ?string $userEmail,
    string $details,
    ?string $endpoint = null,
    string $eventStatus = 'Success',
    ?string $username = null
): void {
    try {
        $db = db();
        ensure_security_schema($db);
        [$threatLevel, $legacySeverity] = normalize_threat_and_severity($threatOrSeverity);
        if (!in_array($eventStatus, ['Success', 'Failed', 'Blocked', 'Suspicious'], true)) {
            $eventStatus = 'Success';
        }
        $ip = sanitize_log_text($_SERVER['REMOTE_ADDR'] ?? null, 45);
        $ua = sanitize_log_text($_SERVER['HTTP_USER_AGENT'] ?? '', 300);
        $safeDetails = sanitize_log_text($details, 1000);
        $safeEndpoint = sanitize_log_text($endpoint ?? ($_SERVER['REQUEST_URI'] ?? null), 255);
        $safeEmail = sanitize_log_text($userEmail, 150);
        $safeUsername = sanitize_log_text($username ?? $userEmail, 120);

        $stmt = $db->prepare(
            'INSERT INTO security_events (event_type, severity, threat_level, event_status, user_id, username, user_email, ip_address, user_agent, details, endpoint)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            sanitize_log_text($eventType, 100),
            $legacySeverity,
            $threatLevel,
            $eventStatus,
            $userId,
            $safeUsername,
            $safeEmail,
            $ip,
            $ua,
            $safeDetails,
            $safeEndpoint
        ]);
    } catch (Exception $e) {
        error_log('log_security_event error: ' . $e->getMessage());
    }
}

/**
 * Create a deduplicated security alert for suspicious or critical threats.
 */
function create_security_alert(
    PDO $db,
    string $alertType,
    string $title,
    string $description,
    string $threatLevel,
    ?string $ip = null,
    ?int $userId = null,
    ?string $username = null
): void {
    try {
        ensure_security_schema($db);
        [$normThreat] = normalize_threat_and_severity($threatLevel);
        $safeIp = sanitize_log_text($ip ?? ($_SERVER['REMOTE_ADDR'] ?? null), 45);

        $dupStmt = $db->prepare(
            "SELECT id FROM security_alerts
             WHERE alert_type = ? AND COALESCE(ip_address, '') = COALESCE(?, '')
               AND status = 'open' AND created_at >= NOW() - INTERVAL 10 MINUTE
             LIMIT 1"
        );
        $dupStmt->execute([$alertType, $safeIp]);
        if ($dupStmt->fetch()) {
            return;
        }

        $ins = $db->prepare(
            'INSERT INTO security_alerts (alert_type, title, description, threat_level, ip_address, user_id, username)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $ins->execute([
            sanitize_log_text($alertType, 100),
            sanitize_log_text($title, 200),
            sanitize_log_text($description, 1000),
            $normThreat,
            $safeIp,
            $userId,
            sanitize_log_text($username, 150)
        ]);
    } catch (Exception $e) {
        error_log('create_security_alert error: ' . $e->getMessage());
    }
}

/**
 * Check whether an IP address is currently temporarily blocked.
 */
function is_ip_blocked(PDO $db, string $ip): ?array {
    try {
        ensure_security_schema($db);
        $stmt = $db->prepare('SELECT id, reason, failed_attempts, blocked_until FROM blocked_ips WHERE ip_address = ? AND blocked_until > NOW() ORDER BY blocked_until DESC LIMIT 1');
        $stmt->execute([$ip]);
        $row = $stmt->fetch();
        return $row ?: null;
    } catch (Exception $e) {
        return null;
    }
}

function check_login_lockout(PDO $db, string $ip, string $email): ?string {
    try {
        ensure_security_schema($db);
        ensure_analytics_schema($db);

        $blocked = is_ip_blocked($db, $ip);
        if ($blocked) {
            return 'Terlalu banyak percobaan login gagal. Akses diblokir sementara hingga ' . $blocked['blocked_until'] . '.';
        }

        $emailStmt = $db->prepare(
            "SELECT COUNT(*) FROM login_logs
             WHERE status = 'failed' AND LOWER(email) = LOWER(?) AND created_at >= NOW() - INTERVAL 15 MINUTE"
        );
        $emailStmt->execute([$email]);
        $emailFails = (int)$emailStmt->fetchColumn();
        if ($emailFails >= 5) {
            return 'Terlalu banyak percobaan login gagal untuk akun ini. Silakan coba lagi setelah 15 menit.';
        }

        $ipStmt = $db->prepare(
            "SELECT COUNT(*) FROM login_logs
             WHERE status = 'failed' AND ip_address = ? AND created_at >= NOW() - INTERVAL 15 MINUTE"
        );
        $ipStmt->execute([$ip]);
        $ipFails = (int)$ipStmt->fetchColumn();
        if ($ipFails >= 20) {
            return 'Terlalu banyak percobaan login gagal dari IP ini. Silakan coba lagi nanti.';
        }
    } catch (Exception $e) {
        return null;
    }
    return null;
}

/**
 * Evaluate failed login thresholds and trigger alerts / temporary IP block when thresholds are exceeded.
 * Rules: 5 fails/15m per email OR 20 fails/15m per IP => login_lockout (CRITICAL).
 */
function evaluate_login_threats(PDO $db, string $ip, string $email, ?int $userId = null): void {
    try {
        ensure_security_schema($db);
        ensure_analytics_schema($db);

        $emailStmt = $db->prepare(
            "SELECT COUNT(*) FROM login_logs
             WHERE status = 'failed' AND LOWER(email) = LOWER(?) AND created_at >= NOW() - INTERVAL 15 MINUTE"
        );
        $emailStmt->execute([$email]);
        $emailFails15m = (int)$emailStmt->fetchColumn();

        $ipStmt = $db->prepare(
            "SELECT COUNT(*) FROM login_logs
             WHERE status = 'failed' AND ip_address = ? AND created_at >= NOW() - INTERVAL 15 MINUTE"
        );
        $ipStmt->execute([$ip]);
        $ipFails15m = (int)$ipStmt->fetchColumn();

        if ($ipFails15m >= 20) {
            log_security_event(
                'login_lockout',
                'critical',
                $userId,
                $email,
                "Lockout IP: $ipFails15m percobaan login gagal dalam 15 menit dari IP $ip.",
                '/api/auth/login.php',
                'Blocked',
                $email
            );
            create_security_alert(
                $db,
                'login_lockout',
                'Brute Force IP Lockout Aktif',
                "IP $ip mencapai $ipFails15m percobaan login gagal dalam 15 menit. Akses diblokir sementara.",
                'critical',
                $ip,
                $userId,
                $email
            );
            if (!is_ip_blocked($db, $ip)) {
                $blk = $db->prepare('INSERT INTO blocked_ips (ip_address, reason, failed_attempts, blocked_until) VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))');
                $blk->execute([$ip, "Brute force threshold ($ipFails15m percobaan gagal dalam 15 menit)", $ipFails15m]);
            }
        } elseif ($emailFails15m >= 5) {
            log_security_event(
                'login_lockout',
                'critical',
                $userId,
                $email,
                "Lockout Akun: $emailFails15m percobaan login gagal dalam 15 menit untuk email $email dari IP $ip.",
                '/api/auth/login.php',
                'Blocked',
                $email
            );
            create_security_alert(
                $db,
                'login_lockout',
                'Lockout Percobaan Login Gagal pada Akun',
                "Akun $email mencapai $emailFails15m percobaan login gagal dalam 15 menit dari IP $ip.",
                'critical',
                $ip,
                $userId,
                $email
            );
        } elseif ($ipFails15m >= 3 || $emailFails15m >= 3) {
            log_security_event(
                'failed_login_threshold',
                'medium',
                $userId,
                $email,
                "Failed Login berulang: email=$emailFails15m, ip=$ipFails15m dalam 15 menit (IP $ip).",
                '/api/auth/login.php',
                'Suspicious',
                $email
            );
        }
    } catch (Exception $e) {
        error_log('evaluate_login_threats error: ' . $e->getMessage());
    }
}

/**
 * Enhanced require_role that also logs unauthorized access attempts and creates alerts
 */
function require_role_secure(string $role): array {
    $u = current_user();
    $endpoint = $_SERVER['REQUEST_URI'] ?? 'unknown';
    if (!$u) {
        $hasCookie = !empty($_COOKIE[session_name()]);
        $tabId = current_tab_id();
        if ($tabId !== null && !empty($_SESSION['tab_expired_notices'][$tabId])) {
            unset($_SESSION['tab_expired_notices'][$tabId]);
            log_security_event('invalid_session', 'medium', null, null, 'Percobaan akses endpoint ' . $role . ' menggunakan sesi yang telah kedaluwarsa.', $endpoint, 'Blocked');
        } elseif ($hasCookie) {
            log_security_event('invalid_session', 'medium', null, null, 'Percobaan akses endpoint ' . $role . ' dengan token sesi tab atau cookie yang tidak valid.', $endpoint, 'Blocked');
        } else {
            log_security_event('unauthorized_access', 'high', null, null, "Guest mencoba mengakses endpoint khusus '$role' tanpa autentikasi.", $endpoint, 'Blocked');
        }
        respond(401, ['error' => 'Belum login.']);
    }
    if ($u['role'] !== $role) {
        log_security_event(
            'unauthorized_admin_access',
            'high',
            (int)$u['id'],
            $u['email'] ?? null,
            "User dengan role '{$u['role']}' mencoba mengakses endpoint khusus '$role'.",
            $endpoint,
            'Blocked',
            $u['name'] ?? null
        );
        create_security_alert(
            db(),
            'unauthorized_admin_access',
            'Percobaan Akses Endpoint Admin Tanpa Izin',
            "Akun {$u['email']} (role: {$u['role']}) mencoba mengakses endpoint $endpoint.",
            'high',
            $_SERVER['REMOTE_ADDR'] ?? null,
            (int)$u['id'],
            $u['name'] ?? $u['email'] ?? null
        );
        respond(403, ['error' => 'Akses ditolak.']);
    }
    return $u;
}

function allowed_image_mimes(): array {
    return [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
        'image/gif'  => 'gif',
    ];
}

function read_backend_env(string $key): ?string {
    $val = getenv($key);
    if ($val !== false) return (string)$val;
    if (array_key_exists($key, $_ENV)) return (string)$_ENV[$key];
    if (array_key_exists($key, $_SERVER)) return (string)$_SERVER[$key];
    return null;
}

function cloudinary_config(): ?array {
    $url = read_backend_env('CLOUDINARY_URL');
    if ($url !== null && trim($url) !== '') {
        $parts = parse_url(trim($url));
        if ($parts !== false && ($parts['scheme'] ?? '') === 'cloudinary' && !empty($parts['host']) && !empty($parts['user']) && isset($parts['pass'])) {
            return [
                'cloud_name' => $parts['host'],
                'api_key'    => rawurldecode($parts['user']),
                'api_secret' => rawurldecode($parts['pass']),
            ];
        }
    }

    $cloudName = trim((string)(read_backend_env('CLOUDINARY_CLOUD_NAME') ?? ''));
    $apiKey = trim((string)(read_backend_env('CLOUDINARY_API_KEY') ?? ''));
    $apiSecret = trim((string)(read_backend_env('CLOUDINARY_API_SECRET') ?? ''));

    if ($cloudName !== '' && $apiKey !== '' && $apiSecret !== '') {
        return [
            'cloud_name' => $cloudName,
            'api_key'    => $apiKey,
            'api_secret' => $apiSecret,
        ];
    }

    return null;
}

function upload_image_to_cloudinary(string $filePath, string $mime, string $folder = 'wikiarena/thumbnails'): string {
    $cfg = cloudinary_config();
    if (!$cfg) {
        throw new RuntimeException('Penyimpanan gambar permanen (Cloudinary) belum dikonfigurasi.');
    }
    if (!function_exists('curl_init')) {
        throw new RuntimeException('Ekstensi cURL tidak tersedia di server.');
    }

    $timestamp = time();
    $sigString = "folder={$folder}&timestamp={$timestamp}" . $cfg['api_secret'];
    $signature = sha1($sigString);

    $ext = allowed_image_mimes()[$mime] ?? 'jpg';
    $uploadName = 'thumb_' . date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $endpoint = 'https://api.cloudinary.com/v1_1/' . rawurlencode($cfg['cloud_name']) . '/image/upload';

    $ch = curl_init($endpoint);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 20,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_POSTFIELDS     => [
            'file'      => new CURLFile($filePath, $mime, $uploadName),
            'api_key'   => $cfg['api_key'],
            'timestamp' => (string)$timestamp,
            'folder'    => $folder,
            'signature' => $signature,
        ],
    ]);

    $raw = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($raw === false || $curlErr !== '') {
        throw new RuntimeException('Gagal menghubungi layanan penyimpanan gambar.');
    }

    $decoded = json_decode($raw, true);
    if ($httpCode < 200 || $httpCode >= 300 || empty($decoded['secure_url'])) {
        throw new RuntimeException('Gagal mengunggah gambar ke layanan penyimpanan permanen.');
    }

    return (string)$decoded['secure_url'];
}

function is_public_ip_safe(string $host): bool {
    $lower = strtolower(trim($host, "[] \t\n\r\0\x0B"));
    if ($lower === '' || $lower === 'localhost' || str_ends_with($lower, '.local') || str_ends_with($lower, '.internal')) {
        return false;
    }

    $flags = FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE;
    if (filter_var($lower, FILTER_VALIDATE_IP) !== false) {
        return filter_var($lower, FILTER_VALIDATE_IP, $flags) !== false;
    }

    $ips = [];
    $v4 = @gethostbynamel($lower);
    if (is_array($v4)) {
        $ips = array_merge($ips, $v4);
    }
    if (function_exists('dns_get_record')) {
        $v6 = @dns_get_record($lower, DNS_AAAA);
        if (is_array($v6)) {
            foreach ($v6 as $rec) {
                if (!empty($rec['ipv6'])) {
                    $ips[] = $rec['ipv6'];
                }
            }
        }
    }

    if (empty($ips)) {
        return false;
    }

    foreach ($ips as $ip) {
        if (filter_var($ip, FILTER_VALIDATE_IP, $flags) === false) {
            return false;
        }
    }
    return true;
}

function fetch_and_validate_external_image(string $url, int $maxBytes = 5242880): array {
    if (!function_exists('curl_init')) {
        throw new RuntimeException('Ekstensi cURL tidak tersedia di server untuk memverifikasi URL gambar.');
    }

    $currentUrl = $url;
    $maxRedirects = 3;

    for ($hop = 0; $hop <= $maxRedirects; $hop++) {
        $parts = parse_url($currentUrl);
        $scheme = strtolower((string)($parts['scheme'] ?? ''));
        $host = (string)($parts['host'] ?? '');
        if (!in_array($scheme, ['http', 'https'], true) || $host === '' || !is_public_ip_safe($host)) {
            throw new RuntimeException('URL gambar tidak diizinkan atau mengarah ke alamat internal.');
        }

        $tmpFile = tempnam(sys_get_temp_dir(), 'wa_img_');
        if ($tmpFile === false) {
            throw new RuntimeException('Gagal memproses file gambar sementara.');
        }

        $fp = fopen($tmpFile, 'wb');
        if ($fp === false) {
            @unlink($tmpFile);
            throw new RuntimeException('Gagal membuka file sementara.');
        }

        $downloaded = 0;
        $tooLarge = false;
        $redirectLocation = null;

        $ch = curl_init($currentUrl);
        curl_setopt_array($ch, [
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_TIMEOUT        => 10,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_USERAGENT      => 'WikiArena-ImageVerifier/1.0',
            CURLOPT_HTTPHEADER     => ['Accept: image/*,*/*;q=0.8'],
            CURLOPT_HEADERFUNCTION => static function ($ch, string $headerLine) use (&$redirectLocation): int {
                if (stripos($headerLine, 'Location:') === 0) {
                    $redirectLocation = trim(substr($headerLine, 9));
                }
                return strlen($headerLine);
            },
            CURLOPT_WRITEFUNCTION  => static function ($ch, string $chunk) use ($fp, &$downloaded, &$tooLarge, $maxBytes): int {
                $len = strlen($chunk);
                $downloaded += $len;
                if ($downloaded > $maxBytes) {
                    $tooLarge = true;
                    return 0;
                }
                fwrite($fp, $chunk);
                return $len;
            },
        ]);

        $ok = curl_exec($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        fclose($fp);

        if ($tooLarge) {
            @unlink($tmpFile);
            throw new RuntimeException('Ukuran gambar dari URL melebihi batas maksimal 5 MB.');
        }

        if (in_array($httpCode, [301, 302, 303, 307, 308], true) && $redirectLocation !== null && $redirectLocation !== '') {
            @unlink($tmpFile);
            if ($hop === $maxRedirects) {
                throw new RuntimeException('URL gambar mengalami terlalu banyak redirect.');
            }
            if (str_starts_with($redirectLocation, '//')) {
                $redirectLocation = $scheme . ':' . $redirectLocation;
            } elseif (str_starts_with($redirectLocation, '/')) {
                $portPart = isset($parts['port']) ? ':' . $parts['port'] : '';
                $redirectLocation = $scheme . '://' . $host . $portPart . $redirectLocation;
            }
            $currentUrl = $redirectLocation;
            continue;
        }

        if ($ok === false || $httpCode < 200 || $httpCode >= 300 || $downloaded === 0) {
            @unlink($tmpFile);
            throw new RuntimeException('URL gambar tidak dapat diakses (HTTP ' . ($httpCode ?: 'error') . ').');
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($tmpFile);
        $allowed = allowed_image_mimes();
        if (!isset($allowed[$mime]) || @getimagesize($tmpFile) === false) {
            @unlink($tmpFile);
            throw new RuntimeException('URL tidak mengarah ke file gambar yang valid (JPG, PNG, WEBP, atau GIF).');
        }

        return [
            'tmp_path'  => $tmpFile,
            'mime'      => $mime,
            'ext'       => $allowed[$mime],
            'final_url' => $currentUrl,
        ];
    }

    throw new RuntimeException('URL gambar tidak dapat diverifikasi.');
}

function validate_and_resolve_thumbnail(string $thumbnail): string {
    $clean = trim($thumbnail);
    if ($clean === '') {
        return '';
    }

    if (preg_match('#^(/api/uploads/|uploads/)#i', $clean)) {
        return $clean;
    }

    if (str_starts_with($clean, '//')) {
        $clean = 'https:' . $clean;
    }

    if (filter_var($clean, FILTER_VALIDATE_URL) === false) {
        respond(400, ['error' => 'Format URL thumbnail tidak valid. Pastikan diawali http:// atau https://']);
    }

    $parts = parse_url($clean);
    $scheme = strtolower((string)($parts['scheme'] ?? ''));
    if (!in_array($scheme, ['http', 'https'], true)) {
        respond(400, ['error' => 'URL thumbnail harus menggunakan protokol http:// atau https://']);
    }

    $host = strtolower((string)($parts['host'] ?? ''));
    if ($host === 'res.cloudinary.com') {
        return $clean;
    }

    try {
        $fetched = fetch_and_validate_external_image($clean);
        try {
            if (cloudinary_config() !== null) {
                return upload_image_to_cloudinary($fetched['tmp_path'], $fetched['mime']);
            }
            return $fetched['final_url'];
        } finally {
            @unlink($fetched['tmp_path']);
        }
    } catch (Throwable $e) {
        respond(400, ['error' => $e->getMessage()]);
    }
}

function ensure_esports_schema(PDO $db): void {
    static $checked = false;
    if ($checked) return;
    $checked = true;
    try {
        $db->exec("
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
        ");

        $db->exec("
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
        ");

        $db->exec("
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
        ");

        $teamCols = $db->query("SHOW COLUMNS FROM teams")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('external_id', $teamCols, true)) {
            $db->exec("ALTER TABLE teams ADD COLUMN external_id VARCHAR(80) NULL UNIQUE AFTER id");
        }

        $matchCols = $db->query("SHOW COLUMNS FROM matches")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('external_id', $matchCols, true)) {
            $db->exec("ALTER TABLE matches ADD COLUMN external_id VARCHAR(80) NULL UNIQUE AFTER id");
        }
        if (!in_array('tournament_id', $matchCols, true)) {
            $db->exec("ALTER TABLE matches ADD COLUMN tournament_id INT NULL AFTER external_id");
        }
        if (!in_array('best_of', $matchCols, true)) {
            $db->exec("ALTER TABLE matches ADD COLUMN best_of TINYINT NULL AFTER winner");
        }
        if (!in_array('stream_url', $matchCols, true)) {
            $db->exec("ALTER TABLE matches ADD COLUMN stream_url VARCHAR(500) NULL AFTER best_of");
        }
        if (!in_array('last_synced_at', $matchCols, true)) {
            $db->exec("ALTER TABLE matches ADD COLUMN last_synced_at TIMESTAMP NULL DEFAULT NULL AFTER status");
        }

        $db->exec("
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
        ");

        $syncCols = $db->query("SHOW COLUMNS FROM esports_sync_state")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('payload_json', $syncCols, true)) {
            $db->exec("ALTER TABLE esports_sync_state ADD COLUMN payload_json MEDIUMTEXT NULL AFTER last_error");
        }

        $db->exec("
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
        ");
    } catch (Exception $e) {
        error_log('ensure_esports_schema error: ' . $e->getMessage());
    }
}
