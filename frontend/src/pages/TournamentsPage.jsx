import { useEffect, useMemo, useState } from 'react';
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
  { key: 'running', label: 'Berlangsung' },
  { key: 'upcoming', label: 'Mendatang' },
  { key: 'completed', label: 'Selesai' },
];

function formatDate(str) {
  if (!str) return '—';
  const iso = str.includes('T') ? str : str.replace(' ', 'T') + 'Z';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? str : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function TournamentLogo({ name, game, logoUrl }) {
  const [imgErr, setImgErr] = useState(false);
  const initials = (name || game || 'ES')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (logoUrl && !imgErr) {
    return (
      <img
        src={logoUrl}
        alt={name}
        className="es-team-logo"
        onError={() => setImgErr(true)}
      />
    );
  }
  return <span className="es-team-fallback">{initials}</span>;
}

export default function TournamentsPage() {
  const [tournaments, setTournaments] = useState([]);
  const [matches, setMatches] = useState([]);
  const [syncMeta, setSyncMeta] = useState(null);
  const [gameFilter, setGameFilter] = useState('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [statusTab, setStatusTab] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const tParams = {};
    if (gameFilter !== 'ALL') tParams.game = gameFilter;
    if (statusTab !== 'all') tParams.status = statusTab;
    const mParams = gameFilter !== 'ALL' ? { game: gameFilter } : {};

    Promise.all([api.tournaments(tParams), api.matches(mParams)])
      .then(([tRes, mRes]) => {
        if (!active) return;
        setTournaments(Array.isArray(tRes.tournaments) ? tRes.tournaments : []);
        setSyncMeta(tRes.sync_meta || null);
        setMatches(Array.isArray(mRes.matches) ? mRes.matches : []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Gagal memuat data turnamen.');
        setTournaments([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [gameFilter, statusTab]);

  const relatedMatchesByTourn = useMemo(() => {
    const map = new Map();
    tournaments.forEach((t) => {
      const tLow = (t.name || '').toLowerCase();
      const matched = matches.filter((m) => {
        if (m.game !== t.game) return false;
        const mLow = (m.tournament_name || '').toLowerCase();
        return mLow === tLow || mLow.includes(tLow) || tLow.includes(mLow);
      });
      map.set(t.id, matched);
    });
    return map;
  }, [tournaments, matches]);

  const regionOptions = useMemo(() => {
    const set = new Set();
    tournaments.forEach((t) => {
      if (t.region) set.add(t.region);
    });
    return ['ALL', ...Array.from(set).sort()];
  }, [tournaments]);

  const filteredTournaments = useMemo(() => {
    if (regionFilter === 'ALL') return tournaments;
    return tournaments.filter((t) => (t.region || '') === regionFilter);
  }, [tournaments, regionFilter]);

  const running = filteredTournaments.filter((t) => t.status === 'running');
  const upcoming = filteredTournaments.filter((t) => t.status === 'upcoming');
  const completed = filteredTournaments.filter((t) => t.status === 'completed');
  const featuredTournament = running[0] || upcoming[0] || filteredTournaments[0] || null;

  const lastUpdated = syncMeta?.last_synced_at ? formatDate(syncMeta.last_synced_at) : null;

  const renderTournamentCard = (t) => {
    const related = relatedMatchesByTourn.get(t.id) || [];
    const isExpanded = expandedId === t.id;
    const badgeClass = t.status === 'running' ? 'live' : t.status;

    return (
      <article key={t.id} className="es-tourn-card">
        <div className="es-tourn-card__head">
          <div className="es-tourn-logo-wrap">
            <TournamentLogo name={t.name} game={t.game} logoUrl={t.logo_url} />
            <div>
              <h3 className="es-tourn-title">{t.name}</h3>
              <div className="es-match-card__meta">
                <span className={`es-badge es-badge--${badgeClass}`}>{t.status.toUpperCase()}</span>
                <span className="es-game-tag">{t.game}</span>
                {t.tier && <span className="es-bo-tag">Tier {t.tier.toUpperCase()}</span>}
                {t.region && <span className="es-bo-tag">{t.region}</span>}
              </div>
            </div>
          </div>
          {t.prize_pool && <div className="es-prize-tag">{t.prize_pool}</div>}
        </div>

        <div className="es-tourn-card__foot">
          <span>
            Jadwal: {formatDate(t.begin_at)} — {formatDate(t.end_at)}
          </span>
          {related.length > 0 && (
            <button
              type="button"
              className={`pub-pill ${isExpanded ? 'is-active' : ''}`}
              onClick={() => setExpandedId(isExpanded ? null : t.id)}
            >
              {isExpanded ? 'Tutup Pertandingan' : `Lihat Pertandingan (${related.length})`}
            </button>
          )}
        </div>

        {isExpanded && related.length > 0 && (
          <div className="es-related-matches">
            {related.map((m) => (
              <div key={m.id} className="es-related-row">
                <span>
                  <strong>{m.team_a}</strong> vs <strong>{m.team_b}</strong>
                </span>
                <span>
                  {m.status === 'upcoming' ? 'UPCOMING' : `${m.score_a ?? 0} : ${m.score_b ?? 0} (${m.status.toUpperCase()})`}
                </span>
              </div>
            ))}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="pub-wrap">
      <div className="pub-header">
        <div>
          <h1>Turnamen Esports</h1>
          <p>Informasi turnamen berlangsung, jadwal mendatang, dan hasil turnamen terbaru.</p>
        </div>
        {lastUpdated && (
          <div className="es-sync-meta">
            <span>Diperbarui: {lastUpdated}</span>
          </div>
        )}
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

      <div className="es-toolbar">
        <div className="pub-filters" style={{ marginBottom: 0 }}>
          {GAME_FILTERS.map((g) => (
            <button
              key={g}
              type="button"
              className={`pub-pill ${gameFilter === g ? 'is-active' : ''}`}
              onClick={() => {
                setGameFilter(g);
                setRegionFilter('ALL');
              }}
            >
              {g === 'ALL' ? 'Semua Game' : g}
            </button>
          ))}
        </div>
        {regionOptions.length > 1 && (
          <select
            className="es-select"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            aria-label="Filter Region Turnamen"
          >
            {regionOptions.map((r) => (
              <option key={r} value={r}>{r === 'ALL' ? 'Semua Region' : r}</option>
            ))}
          </select>
        )}
      </div>

      {!loading && featuredTournament && (
        <section className="es-tourn-banner">
          <div className="es-tourn-logo-wrap">
            <TournamentLogo name={featuredTournament.name} game={featuredTournament.game} logoUrl={featuredTournament.logo_url} />
            <div>
              <span className="wa-badge wa-badge--lime" style={{ marginBottom: '6px' }}>FEATURED TOURNAMENT</span>
              <h2 className="es-tourn-title" style={{ fontSize: '1.15rem' }}>{featuredTournament.name}</h2>
              <div className="es-match-card__meta">
                <span className="es-game-tag">{featuredTournament.game}</span>
                {featuredTournament.region && <span className="es-bo-tag">{featuredTournament.region}</span>}
                <span className="es-sync-meta">
                  {formatDate(featuredTournament.begin_at)} — {formatDate(featuredTournament.end_at)}
                </span>
              </div>
            </div>
          </div>
          {featuredTournament.prize_pool && (
            <div className="es-prize-tag" style={{ fontSize: '1rem' }}>{featuredTournament.prize_pool}</div>
          )}
        </section>
      )}

      {error && <div className="es-error">{error}</div>}

      {loading ? (
        <div className="pub-panel">
          <div className="pub-empty">Memuat data turnamen…</div>
        </div>
      ) : filteredTournaments.length === 0 ? (
        <div className="pub-panel">
          <div className="pub-empty">Belum ada data turnamen untuk filter ini.</div>
        </div>
      ) : (
        <>
          {(statusTab === 'all' || statusTab === 'running') && running.length > 0 && (
            <section className="pub-panel">
              <div className="pub-panel__head">Turnamen Berlangsung ({running.length})</div>
              <div className="es-match-list">{running.map(renderTournamentCard)}</div>
            </section>
          )}

          {(statusTab === 'all' || statusTab === 'upcoming') && (
            <section className="pub-panel">
              <div className="pub-panel__head">Turnamen Mendatang ({upcoming.length})</div>
              {upcoming.length === 0 ? (
                <div className="pub-empty">Belum ada turnamen mendatang pada filter ini.</div>
              ) : (
                <div className="es-match-list">{upcoming.map(renderTournamentCard)}</div>
              )}
            </section>
          )}

          {(statusTab === 'all' || statusTab === 'completed') && (
            <section className="pub-panel">
              <div className="pub-panel__head">Turnamen Selesai ({completed.length})</div>
              {completed.length === 0 ? (
                <div className="pub-empty">Belum ada turnamen selesai pada filter ini.</div>
              ) : (
                <div className="es-match-list">{completed.map(renderTournamentCard)}</div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
