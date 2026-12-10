import { useEffect, useState } from 'react';
import { api } from '../api';
import './PublicPages.css';

const GAME_FILTERS = ['ALL', 'Mobile Legends', 'Valorant', 'PUBG Mobile', 'Free Fire', 'Dota 2', 'League of Legends'];

export default function TeamsRankingsPage({ mode = 'teams' }) {
  const [teams, setTeams] = useState([]);
  const [gameFilter, setGameFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .teams(gameFilter !== 'ALL' ? { game: gameFilter } : {})
      .then((d) => setTeams(Array.isArray(d.teams) ? d.teams : []))
      .catch(() => setTeams([]))
      .finally(() => setLoading(false));
  }, [gameFilter]);

  const isRankings = mode === 'rankings';

  return (
    <div className="pub-wrap">
      <div className="pub-header">
        <div>
          <h1>{isRankings ? 'Peringkat Tim Esports' : 'Direktori Tim Esports'}</h1>
          <p>
            {isRankings
              ? 'Peringkat kompetitif tim berdasarkan poin dan rekor kemenangan.'
              : 'Daftar tim esports profesional dari berbagai divisi game.'}
          </p>
        </div>
      </div>

      <div className="pub-filters">
        {GAME_FILTERS.map((g) => (
          <button
            key={g}
            type="button"
            className={`pub-pill ${gameFilter === g ? 'is-active' : ''}`}
            onClick={() => setGameFilter(g)}
          >
            {g === 'ALL' ? 'Semua Game' : g}
          </button>
        ))}
      </div>

      <section className="pub-panel">
        <div className="pub-panel__head">{isRankings ? 'Global Team Rankings' : 'Registered Teams'}</div>
        {loading ? (
          <div className="pub-empty">Memuat data tim…</div>
        ) : teams.length === 0 ? (
          <div className="pub-empty">
            Belum ada data tim terdaftar di database untuk filter ini.
          </div>
        ) : (
          <div className="pub-table-wrap">
            <table className="pub-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nama Tim</th>
                  <th>Game</th>
                  <th>Region</th>
                  <th>W - L</th>
                  <th>Poin</th>
                </tr>
              </thead>
              <tbody>
                {teams.map((t, idx) => (
                  <tr key={t.id}>
                    <td>#{idx + 1}</td>
                    <td><strong>{t.name}</strong> {t.short_name ? `(${t.short_name})` : ''}</td>
                    <td>{t.game}</td>
                    <td>{t.region || '—'}</td>
                    <td>{t.wins}W - {t.losses}L</td>
                    <td><strong>{t.ranking_points}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
