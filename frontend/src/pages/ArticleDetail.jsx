import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import './ArticleDetail.css';

export default function ArticleDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .articleDetail(slug)
      .then((res) => setArticle(res.article))
      .catch((err) => setError(err.message || 'Artikel tidak ditemukan.'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <section className="article-detail-wrap">
        <p className="detail-state">Memuat artikel…</p>
      </section>
    );
  }

  if (error || !article) {
    return (
      <section className="article-detail-wrap">
        <div className="detail-not-found">
          <h2>Artikel Tidak Ditemukan</h2>
          <p>{error || 'Artikel yang Anda cari belum diterbitkan atau sudah dihapus.'}</p>
          <Link to="/" className="detail-back-btn">← Kembali ke Beranda</Link>
        </div>
      </section>
    );
  }

  const pubDate = new Date(article.published_at || article.created_at).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <article className="article-detail-wrap">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
        <Link to="/" className="detail-breadcrumb" style={{ marginBottom: 0 }}>← Kembali ke Beranda EsportWiki</Link>

        {user && user.role === 'visitor' && (
          <Link
            to={`/kontribusi/edit/${article.slug || article.id}`}
            style={{
              background: 'rgba(56, 189, 248, 0.15)',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              color: '#38bdf8',
              padding: '0.4rem 0.85rem',
              borderRadius: '6px',
              textDecoration: 'none',
              fontSize: '0.86rem',
              fontWeight: 600,
            }}
          >
            ✏️ Edit / Ajukan Revisi Artikel
          </Link>
        )}

        {user && user.role === 'admin' && (
          <Link
            to={`/admin/edit/${article.id}`}
            style={{
              background: '#ff6600',
              color: '#fff',
              padding: '0.4rem 0.85rem',
              borderRadius: '6px',
              textDecoration: 'none',
              fontSize: '0.86rem',
              fontWeight: 600,
            }}
          >
            ✏️ Edit Artikel (Admin)
          </Link>
        )}
      </div>

      <header className="detail-header">
        <span className="detail-category-badge">{article.game}</span>
        <h1 className="detail-title">{article.title}</h1>
        <div className="detail-meta">
          <span>Ditulis oleh <strong>{article.author || 'Tim EsportWiki'}</strong></span>
          <span>•</span>
          <time dateTime={article.published_at || article.created_at}>{pubDate}</time>
        </div>
      </header>

      {article.thumbnail && (
        <div className="detail-cover-wrap">
          <img src={article.thumbnail} alt={article.title} className="detail-cover-img" />
        </div>
      )}

      {article.summary && (
        <p className="detail-summary">{article.summary}</p>
      )}

      <div
        className="detail-content-body"
        dangerouslySetInnerHTML={{
          __html: article.content || `<p>${article.summary || ''}</p>`,
        }}
      />
    </article>
  );
}
