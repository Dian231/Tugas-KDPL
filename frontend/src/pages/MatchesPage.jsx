import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import './PublicPages.css';

const GAME_FILTERS = [
  'ALL',
  'Mobile Legends',
  'Valorant',
  'Dota 2',
  'Counter-Strike 2',
  'PUBG Mobile',
  'League of Legends',
];

const STATUS_TABS = [
  { key: 'all', label: 'Semua' },
  { key: 'live', label: 'Live' },
  { key: 'upcoming', label: 'Mendatang' },
  { key: 'completed', label: 'Selesai' },
];

function parseUtcDate(str) {
  if (!str) return null;
  const iso = str.includes('T') ? str : str.replace(' ', 'T') + 'Z';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toLocalDateKey(dateObj) {
  if (!dateObj) return '';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatCountdown(targetDate, nowMs) {
  if (!targetDate) return '';
  const diffMs = targetDate.getTime() - nowMs;
  if (diffMs <= 0) return 'Segera dimulai';
  const totalMins = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `${days}h ${hours}j lagi`;
  if (hours > 0) return `${hours}j ${mins}m lagi`;
  return `${Math.max(1, mins)}m lagi`;
}

function TeamBadge({ name, logo }) {
  const [imgErr, setImgErr] = useState(false);
  const initials = (name || '?')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (logo && !imgErr) {
    return (
      <img
        src={logo}
        alt={name}
        className="es-team-logo"
        onError={() => setImgErr(true)}
      />
    );
  }
  return <span className="es-team-fallback">{initials}</span>;
}

export default function MatchesPage() {
  const [matches, setMatches] = useState([]);
  const [syncMeta, setSyncMeta] = useState(null);
  const [gameFilter, setGameFilter] = useState('ALL');
  const [statusTab, setStatusTab] = useState('all');
  const [tournamentFilter, setTournamentFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fetchMatches = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const params = {};
      if (gameFilter !== 'ALL') params.game = gameFilter;
      if (statusTab !== 'all') params.status = statusTab;
      const d = await api.matches(params);
      setMatches(Array.isArray(d.matches) ? d.matches : []);
      setSyncMeta(d.sync_meta || null);
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Gagal memuat data pertandingan.');
        setMatches([]);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [gameFilter, statusTab]);

  useEffect(() => {
    fetchMatches(false);
  }, [fetchMatches]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchMatches(true);
      }
    }, 30000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchMatches(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fetchMatches]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const tournamentOptions = useMemo(() => {
    const set = new Set();
    matches.forEach((m) => {
      if (m.tournament_name) set.add(m.tournament_name);
    });
    return ['ALL', ...Array.from(set).sort()];
  }, [matches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (tournamentFilter !== 'ALL' && m.tournament_name !== tournamentFilter) {
        return false;
      }
      if (dateFilter !== '') {
        const key = toLocalDateKey(parseUtcDate(m.match_time));
        if (key !== dateFilter) return false;
      }
      return true;
    });
  }, [matches, tournamentFilter, dateFilter]);

  const liveMatches = filteredMatches.filter((m) => m.status === 'live');
  const upcomingMatches = filteredMatches.filter((m) => m.status === 'upcoming');
  const completedMatches = filteredMatches.filter((m) => m.status === 'completed');

  const todayKey = toLocalDateKey(new Date());
  const tomorrowKey = toLocalDateKey(new Date(Date.now() + 86400000));
  const yesterdayKey = toLocalDateKey(new Date(Date.now() - 86400000));

  const lastUpdatedText = syncMeta?.last_synced_at
    ? parseUtcDate(syncMeta.last_synced_at)?.toLocaleString('id-ID')
    : null;

  const renderMatchCard = (m) => {
    const dt = parseUtcDate(m.match_time);
    const isLive = m.status === 'live';
    const isUpcoming = m.status === 'upcoming';
    const isCompleted = m.status === 'completed';
    const safeStream = m.stream_url && /^https?:\/\//i.test(m.stream_url) ? m.stream_url : null;

    return (
      <article key={m.id} className={`es-match-card ${isLive ? 'is-live' : ''}`}>
        <div className="es-match-card__top">
          <div className="es-match-card__meta">
            <span className={`es-badge es-badge--${m.status}`}>
              {isLive && <span className="es-live-dot" />}
              {m.status.toUpperCase()}
            </span>
            <span className="es-game-tag">{m.game}</span>
            {m.best_of ? <span className="es-bo-tag">BO{m.best_of}</span> : null}
          </div>
          <span className="es-tourn-name" title={m.tournament_name}>
            {m.tournament_name}
          </span>
        </div>

        <div className="es-match-card__body">
          <div className={`es-team ${isCompleted && m.winner === m.team_a ? 'is-winner' : ''}`}>
            <TeamBadge name={m.team_a} logo={m.team_a_logo} />
            <span className="es-team-name">{m.team_a}</span>
          </div>

          <div className="es-score-box">
            {isUpcoming ? (
              <>
                <span className="es-vs">VS</span>
                <span className="es-countdown">{formatCountdown(dt, nowMs)}</span>
              </>
            ) : (
              <span className="es-score">
                {m.score_a ?? 0} <span className="es-score-sep">:</span> {m.score_b ?? 0}
              </span>
            )}
          </div>

          <div className={`es-team es-team--right ${isCompleted && m.winner === m.team_b ? 'is-winner' : ''}`}>
            <span className="es-team-name">{m.team_b}</span>
            <TeamBadge name={m.team_b} logo={m.team_b_logo} />
          </div>
        </div>

        <div className="es-match-card__foot">
          <span>{dt ? dt.toLocaleString('id-ID') : m.match_time}</span>
          <div className="es-match-card__actions">
            {isCompleted && m.winner && (
              <span className="es-winner-pill">Pemenang: {m.winner}</span>
            )}
            {safeStream && (
              <a href={safeStream} target="_blank" rel="noopener noreferrer" className="es-stream-link">
                Tonton Stream ↗
              </a>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="pub-wrap">
      <div className="pub-header">
        <div>
          <h1>Jadwal &amp; Hasil Pertandingan</h1>
          <p>Pantau pertandingan live, jadwal mendatang, dan hasil resmi turnamen esports.</p>
        </div>
        <div className="es-sync-meta">
          {lastUpdatedText ? (
            <span>Sinkronisasi terakhir: {lastUpdatedText}</span>
          ) : (
            <span>Auto-refresh live setiap 30 detik</span>
          )}
        </div>
      </div>

      <div className="pub-filters">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`pub-pill ${statusTab === tab.key ? 'is-active' : ''}`}
            onClick={() => setStatusTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="pub-filters">
        {GAME_FILTERS.map((g) => (
          <button
            key={g}
            type="button"
            className={`pub-pill ${gameFilter === g ? 'is-active' : ''}`}
            onClick={() => {
              setGameFilter(g);
              setTournamentFilter('ALL');
            }}
          >
            {g === 'ALL' ? 'Semua Game' : g}
          </button>
        ))}
      </div>

      <div className="es-toolbar">
        <select
          className="es-select"
          value={tournamentFilter}
          onChange={(e) => setTournamentFilter(e.target.value)}
          aria-label="Filter Turnamen"
        >
          {tournamentOptions.map((t) => (
            <option key={t} value={t}>
              {t === 'ALL' ? 'Semua Turnamen' : t}
            </option>
          ))}
        </select>

        <div className="es-date-nav">
          <button
            type="button"
            className={`pub-pill ${dateFilter === '' ? 'is-active' : ''}`}
            onClick={() => setDateFilter('')}
          >
            Semua Tanggal
          </button>
          <button
            type="button"
            className={`pub-pill ${dateFilter === yesterdayKey ? 'is-active' : ''}`}
            onClick={() => setDateFilter(yesterdayKey)}
          >
            Kemarin
          </button>
          <button
            type="button"
            className={`pub-pill ${dateFilter === todayKey ? 'is-active' : ''}`}
            onClick={() => setDateFilter(todayKey)}
          >
            Hari Ini
          </button>
          <button
            type="button"
            className={`pub-pill ${dateFilter === tomorrowKey ? 'is-active' : ''}`}
            onClick={() => setDateFilter(tomorrowKey)}
          >
            Besok
          </button>
          <input
            type="date"
            className="es-date-input"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Pilih Tanggal"
          />
        </div>
      </div>

      {error && <div className="es-error">{error}</div>}

      {loading ? (
        <div className="pub-panel">
          <div className="pub-empty">Memuat data pertandingan…</div>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="pub-panel">
          <div className="pub-empty">
            Belum ada data pertandingan untuk filter yang dipilih.
          </div>
        </div>
      ) : (
        <>
          {(statusTab === 'all' || statusTab === 'live') && liveMatches.length > 0 && (
            <section className="pub-panel">
              <div className="pub-panel__head es-panel-head-live">
                <span>Live Matches ({liveMatches.length})</span>
                <span className="es-auto-tag">Auto-refresh 30s</span>
              </div>
              <div className="es-match-list">{liveMatches.map(renderMatchCard)}</div>
            </section>
          )}

          {(statusTab === 'all' || statusTab === 'upcoming') && (
            <section className="pub-panel">
              <div className="pub-panel__head">Upcoming Matches ({upcomingMatches.length})</div>
              {upcomingMatches.length === 0 ? (
                <div className="pub-empty">Tidak ada jadwal pertandingan mendatang pada filter ini.</div>
              ) : (
                <div className="es-match-list">{upcomingMatches.map(renderMatchCard)}</div>
              )}
            </section>
          )}

          {(statusTab === 'all' || statusTab === 'completed') && (
            <section className="pub-panel">
              <div className="pub-panel__head">Completed Matches ({completedMatches.length})</div>
              {completedMatches.length === 0 ? (
                <div className="pub-empty">Belum ada hasil pertandingan yang selesai pada filter ini.</div>
              ) : (
                <div className="es-match-list">{completedMatches.map(renderMatchCard)}</div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
