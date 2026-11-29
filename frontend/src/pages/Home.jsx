<<<<<<< HEAD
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
=======
import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { subscribeArticlesUpdated } from '../utils/articleSync';

// Halaman publik: tidak perlu login, hanya menampilkan artikel berstatus 'published'
export default function Home() {
  const { user } = useAuth();
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadArticles = useCallback(() => {
    api
      .articles()
      .then((d) => {
        setArticles(Array.isArray(d.articles) ? d.articles : []);
        setError('');
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadArticles();
    api.categories().then((c) => setCategories(c.categories || [])).catch(() => {});
    const unsubscribe = subscribeArticlesUpdated(loadArticles, 3000);
    return unsubscribe;
  }, [loadArticles]);

  const filteredArticles = useMemo(() => {
    const q = search.toLowerCase().trim();
    return articles.filter((a) => {
      const matchSearch =
        !q ||
        (a.title || '').toLowerCase().includes(q) ||
        (a.summary || '').toLowerCase().includes(q) ||
        (a.author || '').toLowerCase().includes(q);
      const matchCat =
        selectedCategory === 'ALL' || (a.game || '').toLowerCase() === selectedCategory.toLowerCase();
      return matchSearch && matchCat;
    });
  }, [articles, search, selectedCategory]);

  return (
    <section className="wrap" style={{ maxWidth: '1120px', margin: '1.75rem auto 3rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Ensiklopedia esport</h1>
          <p className="lead">Baca artikel tim, turnamen, dan game kompetitif. Tidak perlu akun.</p>
        </div>

        {/* Tombol aksi hanya untuk user login & admin */}
        {user && user.role === 'visitor' && (
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Link
              to="/kontribusi/buat"
              style={{
                background: '#ff6600',
                color: '#fff',
                padding: '0.6rem 1rem',
                borderRadius: '8px',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.9rem',
              }}
            >
              + Buat Artikel
            </Link>
            <Link
              to="/akun"
              style={{
                background: '#25273c',
                border: '1px solid #334155',
                color: '#e2e8f0',
                padding: '0.6rem 1rem',
                borderRadius: '8px',
                textDecoration: 'none',
                fontWeight: 600,
                fontSize: '0.9rem',
              }}
            >
              Kontribusi Saya
            </Link>
          </div>
        )}

        {user && user.role === 'admin' && (
          <Link
            to="/admin"
            style={{
              background: '#ff6600',
              color: '#fff',
              padding: '0.6rem 1rem',
              borderRadius: '8px',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '0.9rem',
            }}
          >
            Dashboard Admin
          </Link>
        )}
      </div>

      {/* Pencarian & Filter Kategori (tersedia untuk semua termasuk Guest) */}
      <div
        style={{
          display: 'flex',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginTop: '1.25rem',
          padding: '0.85rem',
          background: '#25273c',
          border: '1px solid #2e2f44',
          borderRadius: '10px',
        }}
      >
        <input
          type="text"
          placeholder="Cari judul artikel, topik, atau penulis…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: '1 1 260px' }}
        />
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{
            padding: '0.6rem 0.85rem',
            background: '#2c2d3a',
            border: '1px solid #2e2f44',
            borderRadius: '4px',
            color: '#e0e0e6',
            font: 'inherit',
          }}
        >
          <option value="ALL">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>{c.name}</option>
          ))}
        </select>
      </div>

      {error && <p className="error" style={{ marginTop: '1rem' }}>{error}</p>}
      {loading && <p className="state">Memuat artikel…</p>}

      {!loading && filteredArticles.length === 0 && !error && (
        <p className="state">Tidak ada artikel yang sesuai atau belum ada artikel diterbitkan.</p>
      )}

      <div
        className="list"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
          gap: '1.25rem',
          marginTop: '1.5rem',
        }}
      >
        {filteredArticles.map((a) => {
          const articleUrl = `/article/${a.slug || a.id}`;
          const dateStr = new Date(a.published_at || a.created_at).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });

          return (
            <article
              key={a.id}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                marginBottom: 0,
                padding: 0,
                overflow: 'hidden',
              }}
            >
              <div>
                {a.thumbnail && (
                  <Link to={articleUrl} style={{ display: 'block' }}>
                    <img
                      src={a.thumbnail}
                      alt={a.title}
                      style={{
                        width: '100%',
                        height: '175px',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  </Link>
                )}
                <div style={{ padding: '1rem 1.1rem 0.75rem 1.1rem' }}>
                  <span className="tag">{a.game}</span>
                  <h2 style={{ margin: '0.4rem 0 0.5rem 0', fontSize: '1.25rem' }}>
                    <Link to={articleUrl} style={{ color: 'inherit', textDecoration: 'none' }}>
                      {a.title}
                    </Link>
                  </h2>
                  <p style={{ fontSize: '0.92rem', lineHeight: 1.55 }}>{a.summary}</p>
                </div>
              </div>

              <div
                style={{
                  padding: '0.75rem 1.1rem 1rem 1.1rem',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                  color: 'var(--text-muted)',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                }}
              >
                <span>
                  {a.author || 'Tim EsportWiki'} • {dateStr}
                </span>
                <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center' }}>
                  {user && user.role === 'visitor' && (
                    <Link
                      to={`/kontribusi/edit/${a.slug || a.id}`}
                      style={{ color: '#38bdf8', fontWeight: 600, textDecoration: 'none' }}
                    >
                      ✏️ Edit
                    </Link>
                  )}
                  {user && user.role === 'admin' && (
                    <Link
                      to={`/admin/edit/${a.id}`}
                      style={{ color: '#38bdf8', fontWeight: 600, textDecoration: 'none' }}
                    >
                      ✏️ Edit
                    </Link>
                  )}
                  <Link to={articleUrl} style={{ fontWeight: 600, textDecoration: 'none' }}>
                    Baca →
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
