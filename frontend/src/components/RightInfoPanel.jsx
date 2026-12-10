import React from 'react';
import { Link } from 'react-router-dom';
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
    .sort((a, b) => new Date(b.published_at || b.created_at) - new Date(a.published_at || a.created_at))
    .slice(0, 3);

  return (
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
