import React from 'react';
import { Link } from 'react-router-dom';
<<<<<<< HEAD
import './RightInfoPanel.css';

const initials = (g) =>
  (g || '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

const fmt = (a) =>
  new Date(a.published_at || a.created_at).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

function Thumb({ a }) {
  return a.thumbnail ? (
    <img src={a.thumbnail} alt="" className="rip-thumb" />
  ) : (
    <div className="rip-thumb rip-thumb--ph" aria-hidden="true">{initials(a.game)}</div>
  );
}

export default function RightInfoPanel({ approved, className = '' }) {
  const list = approved || [];
  const trending = list.slice(0, 3);
  const latest = [...list]
=======

export default function RightInfoPanel({ approved }) {
  // Assuming approved is an array of published articles with fields: id, title, thumbnail, game, published_at, views (if exists)
  // Trending: pick top 3 by views if available, otherwise fallback to first 3
  const trending = (approved || []).slice(0, 3);
  // Latest published: most recent by published_at
  const latest = [...(approved || [])]
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
    .sort((a, b) => new Date(b.published_at || b.created_at) - new Date(a.published_at || a.created_at))
    .slice(0, 3);

  return (
<<<<<<< HEAD
    <aside className={`rip ${className}`}>
      <section className="rip-section">
        <h3>Trending Articles</h3>
        {trending.length === 0 && <p className="rip-empty">Belum ada artikel.</p>}
        {trending.map((a) => (
          <Link key={a.id} to={`/article/${a.slug || a.id}`} className="rip-item">
            <Thumb a={a} />
            <div className="rip-info">
              <p className="rip-title">{a.title}</p>
              <span className="rip-game">{a.game}</span>
            </div>
          </Link>
        ))}
      </section>

      <section className="rip-section">
        <h3>Latest Published</h3>
        {latest.length === 0 && <p className="rip-empty">Belum ada artikel.</p>}
        {latest.map((a) => (
          <Link key={a.id} to={`/article/${a.slug || a.id}`} className="rip-item">
            <Thumb a={a} />
            <div className="rip-info">
              <p className="rip-title">{a.title}</p>
              <small>{fmt(a)}</small>
            </div>
          </Link>
        ))}
      </section>

      <section className="rip-section">
        <h3>Quick Actions</h3>
        <div className="rip-actions">
          <Link to="/admin/create">Tambah Artikel</Link>
          <Link to="/admin/drafts">Lihat Draft</Link>
          <Link to="/admin/pending">Review Artikel</Link>
        </div>
      </section>
    </aside>
  );
}
=======
    <aside className="right-panel">
      {/* Trending Articles */}
      <section className="panel-section trend">
        <h3>Trending Articles</h3>
        {trending.map(a => (
          <div key={a.id} className="item">
            <img src={a.thumbnail || ''} alt={a.title} className="thumb" />
            <div className="info">
              <p className="title">{a.title}</p>
              <span className="game">{a.game}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Latest Published */}
      <section className="panel-section latest">
        <h3>Latest Published</h3>
        {latest.map(a => (
          <div key={a.id} className="item">
            <img src={a.thumbnail || ''} alt={a.title} className="thumb" />
            <div className="info">
              <p className="title">{a.title}</p>
              <small>{new Date(a.published_at || a.created_at).toLocaleDateString()}</small>
            </div>
          </div>
        ))}
      </section>

      {/* Quick Actions */}
      <section className="panel-section actions">
        <h3>Quick Actions</h3>
        <ul>
          <li><Link to="/admin/create" className="action-link">Tambah Artikel</Link></li>
          <li><Link to="/admin/drafts" className="action-link">Lihat Draft</Link></li>
          <li><Link to="/admin/pending" className="action-link">Review Artikel</Link></li>
        </ul>
      </section>
    </aside>
  );
}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
