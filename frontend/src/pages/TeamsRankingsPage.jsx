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

function TeamLogo({ name, logoUrl }) {
  const [err, setErr] = useState(false);
  const initials = (name || '?')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (logoUrl && !err) {
    return <img src={logoUrl} alt={name} className="es-team-logo" onError={() => setErr(true)} />;
  }
  return <span className="es-team-fallback">{initials}</span>;
}

export default function TeamsRankingsPage({ mode = 'teams' }) {
  const [teams, setTeams] = useState([]);
  const [matches, setMatches] = useState([]);
  const [gameFilter, setGameFilter] = useState('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = gameFilter !== 'ALL' ? { game: gameFilter } : {};

    Promise.all([api.teams(params), api.matches(params)])
      .then(([teamRes, matchRes]) => {
        if (!active) return;
        setTeams(Array.isArray(teamRes.teams) ? teamRes.teams : []);
        setMatches(Array.isArray(matchRes.matches) ? matchRes.matches : []);
        setSelectedTeam(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Gagal memuat data tim.');
        setTeams([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [gameFilter]);

  const regionOptions = useMemo(() => {
    const set = new Set();
    teams.forEach((t) => {
      if (t.region) set.add(t.region);
    });
    return ['ALL', ...Array.from(set).sort()];
  }, [teams]);

  const filteredTeams = useMemo(() => {
    if (regionFilter === 'ALL') return teams;
    return teams.filter((t) => (t.region || '') === regionFilter);
  }, [teams, regionFilter]);

  const hasVerifiedRankings = useMemo(
    () => filteredTeams.some((t) => Number(t.ranking_points) > 0 || Number(t.wins) > 0 || Number(t.losses) > 0),
    [filteredTeams]
  );

  const teamStatsMap = useMemo(() => {
    const map = new Map();
    matches.forEach((m) => {
      [m.team_a, m.team_b].forEach((teamName) => {
        if (!teamName) return;
        const key = teamName.toLowerCase();
        if (!map.has(key)) {
          map.set(key, { tournaments: new Set(), matches: [] });
        }
        const entry = map.get(key);
        if (m.tournament_name) entry.tournaments.add(m.tournament_name);
        entry.matches.push(m);
      });
    });
    return map;
  }, [matches]);

  const isRankings = mode === 'rankings';

  return (
    <div className="pub-wrap">
      <div className="pub-header">
        <div>
          <h1>{isRankings ? 'Peringkat Tim Esports' : 'Direktori Tim Esports'}</h1>
          <p>Daftar tim esports profesional, partisipasi turnamen, dan riwayat pertandingan.</p>
        </div>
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
            aria-label="Filter Region"
          >
            {regionOptions.map((r) => (
              <option key={r} value={r}>{r === 'ALL' ? 'Semua Region' : r}</option>
            ))}
          </select>
        )}
      </div>

      {error && <div className="es-error">{error}</div>}

      <section className="pub-panel">
        <div className="pub-panel__head">
          {hasVerifiedRankings ? 'Tim & Peringkat Terverifikasi' : 'Direktori Tim Terdaftar'}
        </div>
        {loading ? (
          <div className="pub-empty">Memuat data tim…</div>
        ) : filteredTeams.length === 0 ? (
          <div className="pub-empty">
            Belum ada data tim terdaftar di database untuk filter ini.
          </div>
        ) : (
          <div className="pub-table-wrap">
            <table className="pub-table">
              <thead>
                <tr>
                  <th>{hasVerifiedRankings ? 'Rank' : '#'}</th>
                  <th>Tim</th>
                  <th>Game</th>
                  <th>Region</th>
                  <th>Turnamen</th>
                  {hasVerifiedRankings && (
                    <>
                      <th>W - L</th>
                      <th>Poin</th>
                    </>
                  )}
                  <th>Riwayat</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeams.map((t, idx) => {
                  const info = teamStatsMap.get((t.name || '').toLowerCase());
                  const tournCount = info ? info.tournaments.size : 0;
                  const matchCount = info ? info.matches.length : 0;
                  const hasRank = Number(t.ranking_points) > 0 || Number(t.wins) > 0 || Number(t.losses) > 0;
                  const isSelected = selectedTeam?.id === t.id;

                  return (
                    <tr key={t.id}>
                      <td>{hasRank ? `#${idx + 1}` : idx + 1}</td>
                      <td>
                        <div className="es-team-cell">
                          <TeamLogo name={t.name} logoUrl={t.logo_url} />
                          <div>
                            <strong>{t.name}</strong>
                            {t.short_name ? <span className="es-short-tag"> ({t.short_name})</span> : null}
                          </div>
                        </div>
                      </td>
                      <td>{t.game}</td>
                      <td>{t.region || '—'}</td>
                      <td>{tournCount > 0 ? `${tournCount} turnamen` : '—'}</td>
                      {hasVerifiedRankings && (
                        <>
                          <td>{hasRank ? `${t.wins}W - ${t.losses}L` : '—'}</td>
                          <td><strong>{hasRank ? t.ranking_points : '—'}</strong></td>
                        </>
                      )}
                      <td>
                        {matchCount > 0 ? (
                          <button
                            type="button"
                            className={`pub-pill ${isSelected ? 'is-active' : ''}`}
                            onClick={() => setSelectedTeam(isSelected ? null : t)}
                          >
                            {isSelected ? 'Tutup' : `Lihat (${matchCount})`}
                          </button>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedTeam && (
        <section className="pub-panel">
          <div className="pub-panel__head">
            Partisipasi &amp; Riwayat Pertandingan — {selectedTeam.name}
          </div>
          {(() => {
            const info = teamStatsMap.get((selectedTeam.name || '').toLowerCase());
            if (!info || info.matches.length === 0) {
              return <div className="pub-empty">Belum ada riwayat pertandingan tercatat.</div>;
            }
            return (
              <div className="es-team-detail">
                <div className="es-tourn-chips">
                  {Array.from(info.tournaments).map((tn) => (
                    <span key={tn} className="es-game-tag">{tn}</span>
                  ))}
                </div>
                <div className="pub-table-wrap">
                  <table className="pub-table">
                    <thead>
                      <tr>
                        <th>Turnamen</th>
                        <th>Pertandingan</th>
                        <th>Skor</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {info.matches.map((m) => (
                        <tr key={m.id}>
                          <td>{m.tournament_name}</td>
                          <td><strong>{m.team_a}</strong> vs <strong>{m.team_b}</strong></td>
                          <td>{m.status === 'upcoming' ? '—' : `${m.score_a ?? 0} : ${m.score_b ?? 0}`}</td>
                          <td><span className={`es-badge es-badge--${m.status}`}>{m.status.toUpperCase()}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </section>
      )}
    </div>
  );
}
