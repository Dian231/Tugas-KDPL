import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { notifyArticlesUpdated } from '../utils/articleSync';
import './AdminArticlesList.css';

export default function AdminArticlesList({ status = 'draft' }) {
  const isDraft = status === 'draft';
  const navigate = useNavigate();

  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadList = async () => {
    setLoading(true);
    setErr('');
    try {
      const res = await api.adminArticles({ status });
      setArticles(res.articles || []);
    } catch (e) {
      setErr(e.message || 'Gagal memuat daftar artikel.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, [status]);

  const handlePublish = async (article) => {
    if (!window.confirm(`Publikasikan artikel "${article.title}" ke halaman utama sekarang?`)) return;
    setMsg('');
    setErr('');
    try {
      const res = await api.publishArticle(article.id);
      notifyArticlesUpdated();
      setArticles((prev) => prev.filter((a) => a.id !== article.id));
      setMsg(res.message || 'Artikel berhasil diterbitkan.');
    } catch (e) {
      setErr(e.message || 'Gagal memublikasikan artikel.');
    }
  };

  const handleDelete = async (article) => {
    if (!window.confirm(`Hapus permanen artikel "${article.title}"?`)) return;
    setMsg('');
    setErr('');
    try {
      await api.deleteArticle({ id: article.id, article_id: article.id });
      notifyArticlesUpdated();
      setArticles((prev) => prev.filter((a) => a.id !== article.id));
      setMsg(`Artikel "${article.title}" berhasil dihapus.`);
    } catch (e) {
      setErr(e.message || 'Gagal menghapus artikel.');
    }
  };

  const filtered = articles.filter((a) => {
    const q = search.toLowerCase();
    return (
      (a.title || '').toLowerCase().includes(q) ||
      (a.game || '').toLowerCase().includes(q) ||
      (a.author || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="admin-articles-list">
      <div className="aal-header">
        <div>
          <h2>{isDraft ? 'Draft Artikel' : 'Artikel Diterbitkan'}</h2>
          <p className="aal-sub">
            {isDraft
              ? 'Artikel draft tersimpan di database dan belum tampil di halaman utama.'
              : 'Artikel berikut berstatus published dan tampil di halaman utama EsportWiki.'}
          </p>
        </div>
        <Link to="/admin/create" className="aal-btn-primary">
          + Tambah Artikel
        </Link>
      </div>

      {msg && <div className="aal-alert aal-success">{msg}</div>}
      {err && <div className="aal-alert aal-error">{err}</div>}

      <div className="aal-toolbar">
        <input
          type="text"
          placeholder="Cari judul, kategori, atau penulis…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="aal-count">Total: {filtered.length} artikel</span>
      </div>

      {loading ? (
        <p className="aal-loading">Memuat daftar artikel…</p>
      ) : (
        <div className="aal-table-wrap">
          <table className="aal-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Judul & Slug</th>
                <th>Kategori</th>
                <th>Penulis</th>
                <th>{isDraft ? 'Dibuat' : 'Tanggal Publikasi'}</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a, idx) => (
                <tr key={a.id}>
                  <td>{idx + 1}</td>
                  <td>
                    <div className="aal-title">{a.title}</div>
                    <div className="aal-slug">/article/{a.slug || a.id}</div>
                  </td>
                  <td><span className="aal-cat">{a.game}</span></td>
                  <td>{a.author}</td>
                  <td>
                    {new Date(isDraft ? a.created_at : (a.published_at || a.created_at)).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td>
                    <span className={`aal-badge ${isDraft ? 'badge-draft' : 'badge-published'}`}>
                      {isDraft ? 'Draft' : 'Published'}
                    </span>
                  </td>
                  <td>
                    <div className="aal-actions">
                      {isDraft ? (
                        <button
                          type="button"
                          className="aal-btn aal-btn-publish"
                          onClick={() => handlePublish(a)}
                        >
                          Publikasikan
                        </button>
                      ) : (
                        <Link
                          to={`/article/${a.slug || a.id}`}
                          className="aal-btn aal-btn-view"
                        >
                          Lihat
                        </Link>
                      )}
                      <button
                        type="button"
                        className="aal-btn aal-btn-edit"
                        onClick={() => navigate(`/admin/edit/${a.id}`)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="aal-btn aal-btn-delete"
                        onClick={() => handleDelete(a)}
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="aal-empty">
                    {isDraft
                      ? 'Belum ada draft artikel.'
                      : 'Belum ada artikel yang diterbitkan.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
