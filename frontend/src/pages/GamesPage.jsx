import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import './PublicPages.css';

export default function GamesPage() {
  const [categories, setCategories] = useState([]);
  const [articles, setArticles] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.categories().catch(() => ({ categories: [] })),
      api.articles().catch(() => ({ articles: [] })),
      api.matches().catch(() => ({ matches: [] })),
    ])
      .then(([c, a, m]) => {
        setCategories(Array.isArray(c.categories) ? c.categories : []);
        setArticles(Array.isArray(a.articles) ? a.articles : []);
        setMatches(Array.isArray(m.matches) ? m.matches : []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="pub-wrap">
      <div className="pub-header">
        <div>
          <h1>Kategori Game Esports</h1>
          <p>Jelajahi berita, turnamen, dan jadwal pertandingan berdasarkan judul game.</p>
        </div>
      </div>

      {loading ? (
        <div className="pub-empty">Memuat daftar kategori game…</div>
      ) : categories.length === 0 ? (
        <div className="pub-panel"><div className="pub-empty">Belum ada kategori game terdaftar.</div></div>
      ) : (
        <div className="pub-grid">
          {categories.map((c) => {
            const artCount = articles.filter((a) => (a.game || '').toLowerCase() === c.name.toLowerCase()).length;
            const matchCount = matches.filter((m) => (m.game || '').toLowerCase() === c.name.toLowerCase()).length;
            return (
              <Link
                key={c.id}
                to={`/?category=${encodeURIComponent(c.name)}`}
                className="pub-game-card"
              >
                <h3>{c.name}</h3>
                <div className="pub-game-card__meta">
                  {artCount} Artikel Terbit • {matchCount} Pertandingan
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
