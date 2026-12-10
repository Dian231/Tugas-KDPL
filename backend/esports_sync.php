<?php

require_once __DIR__ . '/helpers.php';

function pandascore_api_key(): ?string {
    $key = trim((string)(read_backend_env('PANDASCORE_API_KEY') ?? ''));
    return $key !== '' ? $key : null;
}

function map_pandascore_game_name(string $slug, string $rawName): string {
    $s = strtolower(trim($slug));
    $map = [
        'dota-2'            => 'Dota 2',
        'dota2'             => 'Dota 2',
        'valorant'          => 'Valorant',
        'cs-go'             => 'Counter-Strike 2',
        'cs-2'              => 'Counter-Strike 2',
        'cs2'               => 'Counter-Strike 2',
        'league-of-legends' => 'League of Legends',
        'lol'               => 'League of Legends',
        'pubg'              => 'PUBG Mobile',
        'pubg-mobile'       => 'PUBG Mobile',
        'mlbb'              => 'Mobile Legends',
        'mobile-legends'    => 'Mobile Legends',
        'free-fire'         => 'Free Fire',
        'rl'                => 'Rocket League',
        'ow'                => 'Overwatch 2',
    ];
    if (isset($map[$s])) {
        return $map[$s];
    }
    return $rawName !== '' ? $rawName : 'Esports';
}

function pandascore_get(string $path, int $timeoutSec = 10): array {
    $apiKey = pandascore_api_key();
    if ($apiKey === null) {
        throw new RuntimeException('PANDASCORE_API_KEY belum dikonfigurasi.');
    }
    if (!function_exists('curl_init')) {
        throw new RuntimeException('Ekstensi cURL tidak tersedia di server.');
    }

    $url = 'https://api.pandascore.co' . $path;
    $rateRemaining = null;

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => $timeoutSec,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_USERAGENT      => 'WikiArena-EsportsSync/1.0',
        CURLOPT_HTTPHEADER     => [
            'Accept: application/json',
            'Authorization: Bearer ' . $apiKey,
        ],
        CURLOPT_HEADERFUNCTION => static function ($ch, string $headerLine) use (&$rateRemaining): int {
            if (stripos($headerLine, 'X-Rate-Limit-Remaining:') === 0) {
                $rateRemaining = (int)trim(substr($headerLine, 25));
            }
            return strlen($headerLine);
        },
    ]);

    $raw = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($raw === false || $curlErr !== '') {
        return [
            'ok' => false,
            'http_code' => $httpCode ?: 0,
            'rate_remaining' => $rateRemaining,
            'error' => 'Gagal terhubung ke PandaScore API.',
            'data' => null,
        ];
    }

    if ($httpCode === 429) {
        return [
            'ok' => false,
            'http_code' => 429,
            'rate_remaining' => 0,
            'error' => 'Rate limit PandaScore tercapai.',
            'data' => null,
        ];
    }

    if ($httpCode < 200 || $httpCode >= 300) {
        return [
            'ok' => false,
            'http_code' => $httpCode,
            'rate_remaining' => $rateRemaining,
            'error' => 'PandaScore API mengembalikan HTTP ' . $httpCode . '.',
            'data' => null,
        ];
    }

    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        return [
            'ok' => false,
            'http_code' => $httpCode,
            'rate_remaining' => $rateRemaining,
            'error' => 'Respons PandaScore tidak valid.',
            'data' => null,
        ];
    }

    return [
        'ok' => true,
        'http_code' => $httpCode,
        'rate_remaining' => $rateRemaining,
        'error' => null,
        'data' => $decoded,
    ];
}

function record_esports_sync_log(PDO $db, string $type, string $status, int $fetched, int $upserted, int $durationMs, ?int $httpStatus, ?string $message): void {
    try {
        $stmt = $db->prepare('
            INSERT INTO esports_sync_logs (sync_type, status, items_fetched, items_upserted, duration_ms, http_status, message)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            substr($type, 0, 60),
            $status,
            $fetched,
            $upserted,
            $durationMs,
            $httpStatus,
            $message !== null ? substr($message, 0, 500) : null,
        ]);
    } catch (Throwable $e) {
        error_log('record_esports_sync_log error: ' . $e->getMessage());
    }
}

function update_sync_state(PDO $db, string $key, string $status, ?int $rateRemaining = null, ?string $error = null, int $backoffSeconds = 0): void {
    $nextAllowed = $backoffSeconds > 0 ? date('Y-m-d H:i:s', time() + $backoffSeconds) : null;
    $stmt = $db->prepare('
        INSERT INTO esports_sync_state (sync_key, last_synced_at, next_allowed_at, last_status, rate_limit_remaining, last_error)
        VALUES (?, NOW(), ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            last_synced_at = NOW(),
            next_allowed_at = VALUES(next_allowed_at),
            last_status = VALUES(last_status),
            rate_limit_remaining = COALESCE(VALUES(rate_limit_remaining), rate_limit_remaining),
            last_error = VALUES(last_error)
    ');
    $stmt->execute([
        $key,
        $nextAllowed,
        substr($status, 0, 30),
        $rateRemaining,
        $error !== null ? substr($error, 0, 255) : null,
    ]);
}

function should_sync_key(PDO $db, string $key, int $ttlSeconds): bool {
    $stmt = $db->prepare('SELECT last_synced_at, next_allowed_at FROM esports_sync_state WHERE sync_key = ? LIMIT 1');
    $stmt->execute([$key]);
    $row = $stmt->fetch();
    if (!$row) {
        return true;
    }
    $now = time();
    if (!empty($row['next_allowed_at']) && strtotime((string)$row['next_allowed_at']) > $now) {
        return false;
    }
    if (empty($row['last_synced_at'])) {
        return true;
    }
    return ($now - strtotime((string)$row['last_synced_at'])) >= $ttlSeconds;
}

function get_available_pandascore_games(PDO $db): array {
    static $cachedGames = null;
    if ($cachedGames !== null) {
        return $cachedGames;
    }

    $ttlSeconds = 86400;
    $staleGames = [];

    try {
        $stmt = $db->prepare('SELECT last_synced_at, payload_json FROM esports_sync_state WHERE sync_key = "videogames" LIMIT 1');
        $stmt->execute();
        $row = $stmt->fetch();
        if ($row && !empty($row['payload_json'])) {
            $decoded = json_decode((string)$row['payload_json'], true);
            if (is_array($decoded) && !empty($decoded)) {
                $staleGames = $decoded;
                if (!empty($row['last_synced_at']) && (time() - strtotime((string)$row['last_synced_at'])) < $ttlSeconds) {
                    $cachedGames = $decoded;
                    return $cachedGames;
                }
            }
        }
    } catch (Throwable $e) {
        error_log('get_available_pandascore_games cache read error: ' . $e->getMessage());
    }

    $res = pandascore_get('/videogames?per_page=50');
    if (!$res['ok'] || !is_array($res['data'])) {
        $cachedGames = $staleGames;
        return $cachedGames;
    }

    $available = [];
    foreach ($res['data'] as $vg) {
        $slug = strtolower(trim((string)($vg['slug'] ?? '')));
        $name = trim((string)($vg['name'] ?? ''));
        if ($slug !== '') {
            $available[$slug] = map_pandascore_game_name($slug, $name);
        }
    }

    if (!empty($available)) {
        try {
            $saveStmt = $db->prepare('
                INSERT INTO esports_sync_state (sync_key, last_synced_at, next_allowed_at, last_status, rate_limit_remaining, last_error, payload_json)
                VALUES ("videogames", NOW(), NULL, "success", ?, NULL, ?)
                ON DUPLICATE KEY UPDATE
                    last_synced_at = NOW(),
                    next_allowed_at = NULL,
                    last_status = "success",
                    rate_limit_remaining = COALESCE(VALUES(rate_limit_remaining), rate_limit_remaining),
                    last_error = NULL,
                    payload_json = VALUES(payload_json)
            ');
            $saveStmt->execute([$res['rate_remaining'], json_encode($available)]);
        } catch (Throwable $e) {
            error_log('get_available_pandascore_games cache write error: ' . $e->getMessage());
        }
        $cachedGames = $available;
        return $cachedGames;
    }

    $cachedGames = $staleGames;
    return $cachedGames;
}

function parse_iso_utc(?string $iso): string {
    if (!$iso) {
        return gmdate('Y-m-d H:i:s');
    }
    $ts = strtotime($iso);
    return $ts !== false ? gmdate('Y-m-d H:i:s', $ts) : gmdate('Y-m-d H:i:s');
}

function sync_esports_matches(PDO $db, bool $force = false, int $ttlSeconds = 60): array {
    ensure_esports_schema($db);

    if (pandascore_api_key() === null) {
        return ['synced' => false, 'reason' => 'api_key_missing'];
    }
    if (!$force && !should_sync_key($db, 'matches', $ttlSeconds)) {
        return ['synced' => false, 'reason' => 'cache_fresh'];
    }

    $lockStmt = $db->query("SELECT GET_LOCK('wikiarena_sync_matches', 0)");
    $locked = (int)$lockStmt->fetchColumn();
    if ($locked !== 1) {
        return ['synced' => false, 'reason' => 'lock_busy'];
    }

    $startMs = (int)(microtime(true) * 1000);
    $fetched = 0;
    $upserted = 0;
    $lastHttp = 200;
    $rateRem = null;

    try {
        if (!$force && !should_sync_key($db, 'matches', $ttlSeconds)) {
            return ['synced' => false, 'reason' => 'cache_fresh'];
        }

        $availableGames = get_available_pandascore_games($db);
        $endpoints = [
            'live'      => '/matches/running?per_page=25&sort=begin_at',
            'upcoming'  => '/matches/upcoming?per_page=30&sort=begin_at',
            'completed' => '/matches/past?per_page=30&sort=-end_at',
        ];

        $upsertMatch = $db->prepare('
            INSERT INTO matches (
                external_id, tournament_id, tournament_name, game,
                team_a, team_a_logo, team_b, team_b_logo,
                score_a, score_b, winner, best_of, stream_url,
                match_time, status, last_synced_at
            ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
            ON DUPLICATE KEY UPDATE
                tournament_name = VALUES(tournament_name),
                game = VALUES(game),
                team_a = VALUES(team_a),
                team_a_logo = COALESCE(VALUES(team_a_logo), team_a_logo),
                team_b = VALUES(team_b),
                team_b_logo = COALESCE(VALUES(team_b_logo), team_b_logo),
                score_a = VALUES(score_a),
                score_b = VALUES(score_b),
                winner = VALUES(winner),
                best_of = VALUES(best_of),
                stream_url = COALESCE(VALUES(stream_url), stream_url),
                match_time = VALUES(match_time),
                status = VALUES(status),
                last_synced_at = NOW()
        ');

        $upsertTeam = $db->prepare('
            INSERT INTO teams (external_id, name, short_name, game, region, logo_url)
            VALUES (?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                short_name = COALESCE(VALUES(short_name), short_name),
                logo_url = COALESCE(VALUES(logo_url), logo_url)
        ');

        foreach ($endpoints as $mappedStatus => $path) {
            $res = pandascore_get($path);
            $lastHttp = $res['http_code'];
            if ($res['rate_remaining'] !== null) {
                $rateRem = $res['rate_remaining'];
            }

            if (!$res['ok']) {
                $dur = (int)(microtime(true) * 1000) - $startMs;
                $isRate = ($res['http_code'] === 429);
                update_sync_state($db, 'matches', $isRate ? 'rate_limited' : 'error', $rateRem, $res['error'], $isRate ? 300 : 60);
                record_esports_sync_log($db, 'matches', $isRate ? 'rate_limited' : 'error', $fetched, $upserted, $dur, $lastHttp, $res['error']);
                return ['synced' => false, 'reason' => $res['error']];
            }

            foreach ($res['data'] as $m) {
                $fetched++;
                if (!empty($m['status']) && in_array($m['status'], ['canceled', 'postponed'], true)) {
                    continue;
                }

                $vgSlug = strtolower(trim((string)($m['videogame']['slug'] ?? '')));
                $vgName = trim((string)($m['videogame']['name'] ?? ''));
                if (!empty($availableGames) && $vgSlug !== '' && !isset($availableGames[$vgSlug])) {
                    continue;
                }
                $gameName = $availableGames[$vgSlug] ?? map_pandascore_game_name($vgSlug, $vgName);

                $opponents = $m['opponents'] ?? [];
                if (count($opponents) < 2) {
                    continue;
                }
                $oppA = $opponents[0]['opponent'] ?? [];
                $oppB = $opponents[1]['opponent'] ?? [];
                $teamA = trim((string)($oppA['name'] ?? 'TBD'));
                $teamB = trim((string)($oppB['name'] ?? 'TBD'));
                if ($teamA === '' || $teamB === '') {
                    continue;
                }
                $logoA = !empty($oppA['image_url']) ? (string)$oppA['image_url'] : null;
                $logoB = !empty($oppB['image_url']) ? (string)$oppB['image_url'] : null;

                $scoreA = 0;
                $scoreB = 0;
                $idA = $oppA['id'] ?? null;
                $idB = $oppB['id'] ?? null;
                foreach (($m['results'] ?? []) as $r) {
                    if ($idA !== null && ($r['team_id'] ?? null) == $idA) {
                        $scoreA = (int)($r['score'] ?? 0);
                    } elseif ($idB !== null && ($r['team_id'] ?? null) == $idB) {
                        $scoreB = (int)($r['score'] ?? 0);
                    }
                }

                $winner = null;
                if (!empty($m['winner']['name'])) {
                    $winner = (string)$m['winner']['name'];
                } elseif ($mappedStatus === 'completed' && $scoreA !== $scoreB) {
                    $winner = $scoreA > $scoreB ? $teamA : $teamB;
                }

                $leagueName = trim((string)($m['league']['name'] ?? ''));
                $serieName = trim((string)($m['serie']['full_name'] ?? ($m['tournament']['name'] ?? '')));
                $tournamentName = trim($leagueName . ($serieName !== '' ? ' - ' . $serieName : ''));
                if ($tournamentName === '') {
                    $tournamentName = (string)($m['name'] ?? 'Esports Tournament');
                }
                $tournamentName = mb_substr($tournamentName, 0, 200, 'UTF-8');

                $streamUrl = null;
                if (!empty($m['official_stream_url'])) {
                    $streamUrl = (string)$m['official_stream_url'];
                } elseif (!empty($m['streams_list'][0]['raw_url'])) {
                    $streamUrl = (string)$m['streams_list'][0]['raw_url'];
                }

                $matchTime = parse_iso_utc($m['begin_at'] ?? ($m['scheduled_at'] ?? null));
                $bestOf = isset($m['number_of_games']) ? (int)$m['number_of_games'] : null;
                $extId = 'ps_' . (string)($m['id'] ?? '');

                $upsertMatch->execute([
                    $extId,
                    $tournamentName,
                    $gameName,
                    mb_substr($teamA, 0, 120, 'UTF-8'),
                    $logoA,
                    mb_substr($teamB, 0, 120, 'UTF-8'),
                    $logoB,
                    $scoreA,
                    $scoreB,
                    $winner ? mb_substr($winner, 0, 120, 'UTF-8') : null,
                    $bestOf,
                    $streamUrl ? mb_substr($streamUrl, 0, 500, 'UTF-8') : null,
                    $matchTime,
                    $mappedStatus,
                ]);
                $upserted++;

                foreach ([$oppA, $oppB] as $opp) {
                    if (!empty($opp['id']) && !empty($opp['name'])) {
                        $upsertTeam->execute([
                            'ps_' . (string)$opp['id'],
                            mb_substr((string)$opp['name'], 0, 150, 'UTF-8'),
                            !empty($opp['acronym']) ? mb_substr((string)$opp['acronym'], 0, 40, 'UTF-8') : null,
                            $gameName,
                            !empty($opp['location']) ? mb_substr((string)$opp['location'], 0, 60, 'UTF-8') : null,
                            !empty($opp['image_url']) ? (string)$opp['image_url'] : null,
                        ]);
                    }
                }
            }
        }

        $dur = (int)(microtime(true) * 1000) - $startMs;
        update_sync_state($db, 'matches', 'success', $rateRem, null, 0);
        record_esports_sync_log($db, 'matches', 'success', $fetched, $upserted, $dur, $lastHttp, 'Match sync selesai.');
        return ['synced' => true, 'fetched' => $fetched, 'upserted' => $upserted, 'duration_ms' => $dur];
    } finally {
        $db->query("SELECT RELEASE_LOCK('wikiarena_sync_matches')");
    }
}

function sync_esports_tournaments(PDO $db, bool $force = false, int $ttlSeconds = 600): array {
    ensure_esports_schema($db);

    if (pandascore_api_key() === null) {
        return ['synced' => false, 'reason' => 'api_key_missing'];
    }
    if (!$force && !should_sync_key($db, 'tournaments', $ttlSeconds)) {
        return ['synced' => false, 'reason' => 'cache_fresh'];
    }

    $lockStmt = $db->query("SELECT GET_LOCK('wikiarena_sync_tournaments', 0)");
    $locked = (int)$lockStmt->fetchColumn();
    if ($locked !== 1) {
        return ['synced' => false, 'reason' => 'lock_busy'];
    }

    $startMs = (int)(microtime(true) * 1000);
    $fetched = 0;
    $upserted = 0;
    $lastHttp = 200;
    $rateRem = null;

    try {
        if (!$force && !should_sync_key($db, 'tournaments', $ttlSeconds)) {
            return ['synced' => false, 'reason' => 'cache_fresh'];
        }

        $availableGames = get_available_pandascore_games($db);
        $endpoints = [
            'running'   => '/tournaments/running?per_page=20&sort=begin_at',
            'upcoming'  => '/tournaments/upcoming?per_page=25&sort=begin_at',
            'completed' => '/tournaments/past?per_page=25&sort=-end_at',
        ];

        $upsertTourn = $db->prepare('
            INSERT INTO tournaments (
                external_id, name, slug, game, tier, region, prize_pool, logo_url, begin_at, end_at, status, source
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "pandascore")
            ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                game = VALUES(game),
                tier = VALUES(tier),
                region = VALUES(region),
                prize_pool = COALESCE(VALUES(prize_pool), prize_pool),
                logo_url = COALESCE(VALUES(logo_url), logo_url),
                begin_at = VALUES(begin_at),
                end_at = VALUES(end_at),
                status = VALUES(status)
        ');

        foreach ($endpoints as $mappedStatus => $path) {
            $res = pandascore_get($path);
            $lastHttp = $res['http_code'];
            if ($res['rate_remaining'] !== null) {
                $rateRem = $res['rate_remaining'];
            }

            if (!$res['ok']) {
                $dur = (int)(microtime(true) * 1000) - $startMs;
                $isRate = ($res['http_code'] === 429);
                update_sync_state($db, 'tournaments', $isRate ? 'rate_limited' : 'error', $rateRem, $res['error'], $isRate ? 300 : 60);
                record_esports_sync_log($db, 'tournaments', $isRate ? 'rate_limited' : 'error', $fetched, $upserted, $dur, $lastHttp, $res['error']);
                return ['synced' => false, 'reason' => $res['error']];
            }

            foreach ($res['data'] as $t) {
                $fetched++;
                $vgSlug = strtolower(trim((string)($t['videogame']['slug'] ?? '')));
                $vgName = trim((string)($t['videogame']['name'] ?? ''));
                if (!empty($availableGames) && $vgSlug !== '' && !isset($availableGames[$vgSlug])) {
                    continue;
                }
                $gameName = $availableGames[$vgSlug] ?? map_pandascore_game_name($vgSlug, $vgName);

                $leagueName = trim((string)($t['league']['name'] ?? ''));
                $tName = trim((string)($t['name'] ?? ''));
                $fullName = trim($leagueName . ($tName !== '' ? ($leagueName !== '' ? ' - ' : '') . $tName : ''));
                if ($fullName === '') {
                    $fullName = 'Esports Tournament';
                }

                $upsertTourn->execute([
                    'ps_' . (string)($t['id'] ?? ''),
                    mb_substr($fullName, 0, 200, 'UTF-8'),
                    !empty($t['slug']) ? mb_substr((string)$t['slug'], 0, 220, 'UTF-8') : null,
                    $gameName,
                    !empty($t['tier']) ? mb_substr((string)$t['tier'], 0, 30, 'UTF-8') : null,
                    !empty($t['region']) ? mb_substr((string)$t['region'], 0, 60, 'UTF-8') : null,
                    !empty($t['prizepool']) ? mb_substr((string)$t['prizepool'], 0, 100, 'UTF-8') : null,
                    !empty($t['league']['image_url']) ? (string)$t['league']['image_url'] : null,
                    !empty($t['begin_at']) ? parse_iso_utc((string)$t['begin_at']) : null,
                    !empty($t['end_at']) ? parse_iso_utc((string)$t['end_at']) : null,
                    $mappedStatus,
                ]);
                $upserted++;
            }
        }

        $dur = (int)(microtime(true) * 1000) - $startMs;
        update_sync_state($db, 'tournaments', 'success', $rateRem, null, 0);
        record_esports_sync_log($db, 'tournaments', 'success', $fetched, $upserted, $dur, $lastHttp, 'Tournament sync selesai.');
        return ['synced' => true, 'fetched' => $fetched, 'upserted' => $upserted, 'duration_ms' => $dur];
    } finally {
        $db->query("SELECT RELEASE_LOCK('wikiarena_sync_tournaments')");
    }
}
