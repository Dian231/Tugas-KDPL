<?php

(static function (): void {
    $readEnv = static function (string $key): ?string {
        $val = getenv($key);
        if ($val !== false) {
            return (string)$val;
        }
        if (array_key_exists($key, $_ENV)) {
            return (string)$_ENV[$key];
        }
        if (array_key_exists($key, $_SERVER)) {
            return (string)$_SERVER[$key];
        }
        return null;
    };

    $parsedUrl = [];
    $databaseUrl = $readEnv('DATABASE_URL');

    if ($databaseUrl !== null && trim($databaseUrl) !== '') {
        $parts = parse_url(trim($databaseUrl));
        if ($parts === false || empty($parts['scheme']) || empty($parts['host'])) {
            throw new RuntimeException('Konfigurasi DATABASE_URL tidak valid.');
        }

        $scheme = strtolower($parts['scheme']);
        if (!in_array($scheme, ['mysql', 'mysql2', 'mariadb'], true)) {
            throw new RuntimeException('Skema DATABASE_URL tidak didukung.');
        }

        $dbNameFromUrl = isset($parts['path']) ? rawurldecode(ltrim($parts['path'], '/')) : '';
        $userFromUrl = isset($parts['user']) ? rawurldecode($parts['user']) : '';
        $passFromUrl = isset($parts['pass']) ? rawurldecode($parts['pass']) : '';

        if ($dbNameFromUrl === '' || $userFromUrl === '') {
            throw new RuntimeException('Konfigurasi DATABASE_URL tidak lengkap.');
        }

        $parsedUrl = [
            'host' => $parts['host'],
            'port' => isset($parts['port']) ? (string)$parts['port'] : '3306',
            'name' => $dbNameFromUrl,
            'user' => $userFromUrl,
            'pass' => $passFromUrl,
        ];
    }

    $envHost = $readEnv('DB_HOST');
    $envPort = $readEnv('DB_PORT');
    $envName = $readEnv('DB_NAME');
    $envUser = $readEnv('DB_USER');
    $envPass = $readEnv('DB_PASS');
    $envFrontend = $readEnv('FRONTEND_ORIGIN');

    define('DB_HOST', ($envHost !== null && $envHost !== '') ? $envHost : ($parsedUrl['host'] ?? '127.0.0.1'));
    define('DB_PORT', ($envPort !== null && $envPort !== '') ? $envPort : ($parsedUrl['port'] ?? '3306'));
    define('DB_NAME', ($envName !== null && $envName !== '') ? $envName : ($parsedUrl['name'] ?? 'esport_wiki'));
    define('DB_USER', ($envUser !== null && $envUser !== '') ? $envUser : ($parsedUrl['user'] ?? 'root'));
    define('DB_PASS', $envPass !== null ? $envPass : ($parsedUrl['pass'] ?? ''));

    define('FRONTEND_ORIGIN', ($envFrontend !== null && $envFrontend !== '') ? $envFrontend : 'http://localhost:5173');
})();
