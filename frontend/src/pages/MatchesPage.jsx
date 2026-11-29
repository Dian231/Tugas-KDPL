import { useEffect, useState } from 'react';
import { api } from '../api';
import './PublicPages.css';

const GAME_FILTERS = ['ALL', 'Mobile Legends', 'Valorant', 'PUBG Mobile', 'Free Fire', 'Dota 2', 'League of Legends'];

export default function MatchesPage() {
  const [matches, setMatches] = useState([]);
  const [gameFilter, setGameFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .matches(gameFilter !== 'ALL' ? { game: gameFilter } : {})
      .then((d) => setMatches(Array.isArray(d.matches) ? d.matches : []))
      .catch(() => setMatches([]))
      .finally(() => setLoading(false));
  }, [gameFilter]);

  const upcoming = matches.filter((m) => m.status === 'upcoming' || m.status === 'live');
  const completed = matches.filter((m) => m.status === 'completed');

  return (
    <div className="pub-wrap">
      <div className="pub-header">
        <div>
          <h1>Jadwal & Hasil Pertandingan</h1>
          <p>Pantau jadwal pertandingan mendatang dan hasil akhir turnamen esports.</p>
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

      {loading ? (
        <div className="pub-empty">Memuat data pertandingan…</div>
      ) : (
        <>
          <section className="pub-panel">
            <div className="pub-panel__head">Upcoming & Live Matches</div>
            {upcoming.length === 0 ? (
              <div className="pub-empty">
                Belum ada jadwal pertandingan mendatang untuk filter ini. Data akan muncul otomatis setelah ditambahkan ke database.
              </div>
            ) : (
              <div className="pub-table-wrap">
                <table className="pub-table">
                  <thead>
                    <tr>
                      <th>Turnamen</th>
                      <th>Game</th>
                      <th>Pertandingan</th>
                      <th>Waktu</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcoming.map((m) => (
                      <tr key={m.id}>
                        <td>{m.tournament_name}</td>
                        <td>{m.game}</td>
                        <td><strong>{m.team_a}</strong> vs <strong>{m.team_b}</strong></td>
                        <td>{new Date(m.match_time).toLocaleString('id-ID')}</td>
                        <td>{m.status.toUpperCase()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="pub-panel">
            <div className="pub-panel__head">Recent Results</div>
            {completed.length === 0 ? (
              <div className="pub-empty">Belum ada hasil pertandingan yang selesai.</div>
            ) : (
              <div className="pub-table-wrap">
                <table className="pub-table">
                  <thead>
                    <tr>
                      <th>Turnamen</th>
                      <th>Game</th>
                      <th>Tim</th>
                      <th>Skor</th>
                      <th>Pemenang</th>
                      <th>Tanggal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {completed.map((m) => (
                      <tr key={m.id}>
                        <td>{m.tournament_name}</td>
                        <td>{m.game}</td>
                        <td>{m.team_a} vs {m.team_b}</td>
                        <td><strong>{m.score_a ?? 0} - {m.score_b ?? 0}</strong></td>
                        <td>{m.winner || '—'}</td>
                        <td>{new Date(m.match_time).toLocaleDateString('id-ID')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
