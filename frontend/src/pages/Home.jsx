import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { subscribeArticlesUpdated } from '../utils/articleSync';
import './Home.css';

export default function Home() {
  const { user } = useAuth();
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [liveMatches, setLiveMatches] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [teams, setTeams] = useState([]);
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
    api.matches({ status: 'live' }).then((m) => setLiveMatches(Array.isArray(m.matches) ? m.matches : [])).catch(() => {});
    api.tournaments().then((t) => setTournaments(Array.isArray(t.tournaments) ? t.tournaments : [])).catch(() => {});
    api.teams().then((tm) => setTeams(Array.isArray(tm.teams) ? tm.teams : [])).catch(() => {});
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

  const featuredArticles = useMemo(() => articles.slice(0, 3), [articles]);
  const featuredTournaments = useMemo(() => tournaments.slice(0, 4), [tournaments]);
  const popularTeams = useMemo(() => teams.slice(0, 6), [teams]);

  const popularGames = useMemo(() => {
    const counts = new Map();
    articles.forEach((a) => {
      if (a.game) counts.set(a.game, (counts.get(a.game) || 0) + 1);
    });
    const list = categories.length > 0
      ? categories.map((c) => ({ name: c.name, count: counts.get(c.name) || 0 }))
      : Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
    return list.slice(0, 8);
  }, [categories, articles]);

  return (
    <div className="wa-home">
      <section className="wa-hero">
        <div className="wa-hero__glow" aria-hidden="true" />
        <div className="wa-hero__content">
          <span className="wa-badge wa-badge--lime">WIKIARENA — ESPORTS HUB</span>
          <h1>Discover the World of <span>Esports</span></h1>
          <p className="wa-hero__desc">
            Ensiklopedia esports, jadwal &amp; skor pertandingan, informasi turnamen, serta direktori tim kompetitif dalam satu platform modern.
          </p>

          <div className="wa-hero__ctas">
            <a href="#articles" className="wa-btn wa-btn--primary">Jelajahi Artikel</a>
            <Link to="/matches" className="wa-btn wa-btn--secondary">Live &amp; Jadwal Match</Link>
            {user && user.role === 'visitor' && (
              <>
                <Link to="/kontribusi/buat" className="wa-btn wa-btn--secondary">+ Buat Artikel</Link>
                <Link to="/akun" className="wa-btn wa-btn--secondary">Kontribusi Saya</Link>
              </>
            )}
            {user && user.role === 'admin' && (
              <Link to="/admin" className="wa-btn wa-btn--secondary">Dashboard Admin</Link>
            )}
          </div>

          <div className="wa-search-bar">
            <input
              type="search"
              placeholder="Cari judul artikel, topik, atau penulis…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari artikel"
            />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter kategori"
            >
              <option value="ALL">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <div className="wa-container">
        {popularGames.length > 0 && (
          <section className="wa-section">
            <div className="wa-section__head">
              <h2>Popular Games</h2>
              <button
                type="button"
                className="wa-link-btn"
                onClick={() => setSelectedCategory('ALL')}
              >
                Reset Filter
              </button>
            </div>
            <div className="wa-games-strip">
              {popularGames.map((g) => (
                <button
                  key={g.name}
                  type="button"
                  className={`wa-game-chip ${selectedCategory === g.name ? 'is-active' : ''}`}
                  onClick={() => setSelectedCategory(selectedCategory === g.name ? 'ALL' : g.name)}
                >
                  <span className="wa-game-chip__name">{g.name}</span>
                  <span className="wa-game-chip__count">{g.count} artikel</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {featuredArticles.length > 0 && (
          <section className="wa-section">
            <div className="wa-section__head">
              <h2>Featured Articles</h2>
              <a href="#articles" className="wa-section__link">Lihat semua →</a>
            </div>
            <div className="wa-featured-grid">
              {featuredArticles.map((a) => (
                <Link key={a.id} to={`/article/${a.slug || a.id}`} className="wa-featured-card">
                  <div className="wa-card-thumb">
                    {a.thumbnail ? (
                      <img src={a.thumbnail} alt={a.title} />
                    ) : (
                      <div className="wa-card-thumb__fallback">{(a.game || 'EW').slice(0, 2).toUpperCase()}</div>
                    )}
                    <span className="wa-card-cat">{a.game}</span>
                  </div>
                  <div className="wa-card-body">
                    <h3>{a.title}</h3>
                    <p>{a.summary}</p>
                    <div className="wa-card-foot">
                      <span>{a.author || 'Admin'}</span>
                      <span className="wa-card-read">Baca →</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section id="articles" className="wa-section">
          <div className="wa-section__head">
            <h2>Latest Articles</h2>
            <span className="wa-muted">{filteredArticles.length} artikel</span>
          </div>

          {loading ? (
            <div className="wa-state-box">Memuat artikel…</div>
          ) : error ? (
            <div className="wa-state-box wa-state-box--error">{error}</div>
          ) : filteredArticles.length === 0 ? (
            <div className="wa-state-box">Tidak ada artikel yang sesuai atau belum ada artikel diterbitkan.</div>
          ) : (
            <div className="wa-articles-grid">
              {filteredArticles.map((a) => {
                const dateStr = new Date(a.published_at || a.created_at).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });
                return (
                  <article key={a.id} className="wa-article-card">
                    <Link to={`/article/${a.slug || a.id}`} className="wa-article-card__link">
                      <div className="wa-card-thumb">
                        {a.thumbnail ? (
                          <img src={a.thumbnail} alt={a.title} />
                        ) : (
                          <div className="wa-card-thumb__fallback">{(a.game || 'EW').slice(0, 2).toUpperCase()}</div>
                        )}
                        <span className="wa-card-cat">{a.game}</span>
                      </div>
                      <div className="wa-card-body">
                        <h3>{a.title}</h3>
                        <p>{a.summary}</p>
                        <div className="wa-card-foot">
                          <span>{a.author || 'Tim WikiArena'} • {dateStr}</span>
                          <span className="wa-card-read">Baca →</span>
                        </div>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="wa-section">
          <div className="wa-section__head">
            <h2>Live Matches</h2>
            <Link to="/matches" className="wa-section__link">Semua Pertandingan →</Link>
          </div>
          {liveMatches.length === 0 ? (
            <div className="wa-state-box">
              Tidak ada pertandingan live saat ini. Cek jadwal &amp; hasil terbaru di halaman{' '}
              <Link to="/matches">Pertandingan</Link>.
            </div>
          ) : (
            <div className="wa-mini-grid">
              {liveMatches.slice(0, 4).map((m) => (
                <Link key={m.id} to="/matches" className="wa-mini-card wa-mini-card--live">
                  <div className="wa-mini-card__top">
                    <span className="wa-badge wa-badge--lime">LIVE</span>
                    <span>{m.game}</span>
                  </div>
                  <div className="wa-mini-card__teams">
                    <span>{m.team_a}</span>
                    <strong>{m.score_a ?? 0} : {m.score_b ?? 0}</strong>
                    <span>{m.team_b}</span>
                  </div>
                  <div className="wa-mini-card__sub">{m.tournament_name}</div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="wa-section">
          <div className="wa-section__head">
            <h2>Featured Tournaments</h2>
            <Link to="/tournaments" className="wa-section__link">Semua Turnamen →</Link>
          </div>
          {featuredTournaments.length === 0 ? (
            <div className="wa-state-box">
              Belum ada data turnamen tersinkronisasi. Lihat detail di halaman{' '}
              <Link to="/tournaments">Turnamen</Link>.
            </div>
          ) : (
            <div className="wa-mini-grid">
              {featuredTournaments.map((t) => (
                <Link key={t.id} to="/tournaments" className="wa-mini-card">
                  <div className="wa-mini-card__top">
                    <span className="wa-badge wa-badge--purple">{t.status.toUpperCase()}</span>
                    <span>{t.game}</span>
                  </div>
                  <strong className="wa-mini-card__title">{t.name}</strong>
                  <div className="wa-mini-card__sub">
                    {t.prize_pool ? t.prize_pool : (t.region || 'Esports Tournament')}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {popularTeams.length > 0 && (
          <section className="wa-section">
            <div className="wa-section__head">
              <h2>Popular Teams</h2>
              <Link to="/teams" className="wa-section__link">Direktori Tim →</Link>
            </div>
            <div className="wa-teams-strip">
              {popularTeams.map((tm) => (
                <Link key={tm.id} to="/teams" className="wa-team-pill">
                  {tm.logo_url ? (
                    <img src={tm.logo_url} alt={tm.name} />
                  ) : (
                    <span className="wa-team-pill__init">{(tm.name || 'T').slice(0, 2).toUpperCase()}</span>
                  )}
                  <div>
                    <strong>{tm.name}</strong>
                    <small>{tm.game}</small>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      <footer className="wa-footer">
        <div className="wa-footer__inner">
          <div>
            <strong>Wiki<span style={{ color: 'var(--accent)' }}>Arena</span></strong>
            <p>Esports Hub &amp; Ensiklopedia Komunitas</p>
          </div>
          <div className="wa-footer__links">
            <Link to="/">Beranda</Link>
            <Link to="/matches">Pertandingan</Link>
            <Link to="/tournaments">Turnamen</Link>
            <Link to="/teams">Tim</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
