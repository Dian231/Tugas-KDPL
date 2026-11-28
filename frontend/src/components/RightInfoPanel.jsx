import React from 'react';
import { Link } from 'react-router-dom';

export default function RightInfoPanel({ approved }) {
  // Assuming approved is an array of published articles with fields: id, title, thumbnail, game, published_at, views (if exists)
  // Trending: pick top 3 by views if available, otherwise fallback to first 3
  const trending = (approved || []).slice(0, 3);
  // Latest published: most recent by published_at
  const latest = [...(approved || [])]
    .sort((a, b) => new Date(b.published_at || b.created_at) - new Date(a.published_at || a.created_at))
    .slice(0, 3);

  return (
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
