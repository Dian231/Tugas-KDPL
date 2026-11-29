import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

// Warna aksen per game; game lain pakai palet cadangan
const GAME_COLORS = {
  'Dota 2': '#c0201c',
  'Valorant': '#fd4556',
  'Mobile Legends': '#d4a017',
};
const FALLBACK = ['#2e86de', '#27ae60', '#8e44ad', '#e67e22', '#16a085'];

const initials = (g) =>
  g.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

const formatDate = (d) =>
  d
    ? new Date(d.replace(' ', 'T')).toLocaleDateString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric',
      })
    : '';

export default function Home() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [game, setGame] = useState('');

  useEffect(() => {
    api
      .articles()
      .then((d) => setArticles(d.articles || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const games = useMemo(
    () => [...new Set(articles.map((a) => a.game).filter(Boolean))],
    [articles]
  );

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = articles.filter(
      (a) =>
        (!game || a.game === game) &&
        (!q ||
          [a.title, a.excerpt, a.author, a.game]
            .join(' ')
            .toLowerCase()
            .includes(q))
    );
    const map = {};
    filtered.forEach((a) => {
      (map[a.game || 'Lainnya'] ||= []).push(a);
    });
    return Object.entries(map);
  }, [articles, query, game]);

  const colorOf = (g) =>
    GAME_COLORS[g] || FALLBACK[Math.max(games.indexOf(g), 0) % FALLBACK.length];

  return (
    <div className="home">
      <section className="home-hero">
        <h1>
          Ensiklopedia <span>Esport</span>
        </h1>
        <p>Baca artikel tim, turnamen, dan game kompetitif. Tidak perlu akun.</p>

        <div className="home-search">
          <select value={game} onChange={(e) => setGame(e.target.value)}>
            <option value="">Semua Game</option>
            {games.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul artikel, topik, atau penulis..."
          />
        </div>

        <div className="home-stats">
          <div><b>{articles.length}</b>Artikel</div>
          <div><b>{games.length}</b>Game</div>
        </div>
      </section>

      <section className="home-main">
        {loading && <p className="state">Memuat…</p>}
        {error && <p className="state error">{error}</p>}
        {!loading && !error && groups.length === 0 && (
          <p className="state">Tidak ada artikel yang cocok.</p>
        )}

        <div className="home-grid">
          {groups.map(([g, list]) => (
            <article key={g} className="gcard" style={{ '--c': colorOf(g) }}>
              <div className="gcard-banner">
                <h2>{g}</h2>
                <div className="gcard-badge">{initials(g)}</div>
              </div>
              <div className="gcard-list">
                {list.slice(0, 5).map((a) => (
                  <Link key={a.id} to={`/article/${a.slug}`}>
                    {a.title}
                    <small>
                      {a.author} • {formatDate(a.published_at)}
                    </small>
                  </Link>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="home-footer">
        &copy; 2026 EsportWiki • Proyek KDPL
      </footer>
    </div>
  );
}