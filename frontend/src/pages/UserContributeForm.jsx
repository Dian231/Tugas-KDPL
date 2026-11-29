import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import RichTextEditor from '../components/RichTextEditor';
import '../components/AddArticleForm.css';

export default function UserContributeForm() {
  const { slug } = useParams(); // If present, proposing a revision for an existing published article
  const [searchParams] = useSearchParams();
  const draftIdParam = searchParams.get('draft');
  const isRevisionMode = Boolean(slug);

  const navigate = useNavigate();
  const { user } = useAuth();

  const [categories, setCategories] = useState([]);
  const [targetArticleId, setTargetArticleId] = useState(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [game, setGame] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isRevisionMode || Boolean(draftIdParam));
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    api
      .categories()
      .then((res) => {
        const list = res.categories || [];
        setCategories(list);
        if (!isRevisionMode && !draftIdParam && list.length > 0) {
          setCategoryId(String(list[0].id));
          setGame(list[0].name);
        }
      })
      .catch(() => {});
  }, [isRevisionMode, draftIdParam]);

  // Load existing published article for revision
  useEffect(() => {
    if (!isRevisionMode) return;
    setInitialLoading(true);
    api
      .articleDetail(slug)
      .then((res) => {
        const a = res.article;
        if (!a) return;
        setTargetArticleId(a.id);
        setTitle(a.title || '');
        setCategoryId(a.category_id ? String(a.category_id) : '');
        setGame(a.game || '');
        setThumbnail(a.thumbnail || '');
        setSummary(a.summary || '');
        setContent(a.content || a.summary || '');
      })
      .catch((e) => setError(e.message || 'Artikel tidak ditemukan.'))
      .finally(() => setInitialLoading(false));
  }, [slug, isRevisionMode]);

  // Load existing user draft if editing draft
  useEffect(() => {
    if (!draftIdParam || isRevisionMode) return;
    setInitialLoading(true);
    api
      .userArticles()
      .then((res) => {
        const d = (res.drafts || []).find((item) => String(item.id) === String(draftIdParam));
        if (!d) {
          setError('Draft tidak ditemukan.');
          return;
        }
        setTitle(d.title || '');
        setCategoryId(d.category_id ? String(d.category_id) : '');
        setGame(d.game || '');
        setThumbnail(d.thumbnail || '');
        setSummary(d.summary || '');
        setContent(d.content || d.summary || '');
      })
      .catch((e) => setError(e.message || 'Gagal memuat draft.'))
      .finally(() => setInitialLoading(false));
  }, [draftIdParam, isRevisionMode]);

  const handleCategoryChange = (e) => {
    const val = e.target.value;
    setCategoryId(val);
    const found = categories.find((c) => String(c.id) === val);
    if (found) setGame(found.name);
  };

  const stripHtml = (html) => {
    const tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    return (tmp.textContent || tmp.innerText || '').trim();
  };

  const handleSubmit = async (targetStatus) => {
    setError('');
    setSuccessMsg('');

    if (!title.trim()) {
      setError('Judul artikel wajib diisi.');
      return;
    }
    if (!game.trim() && !categoryId) {
      setError('Kategori artikel wajib dipilih.');
      return;
    }
    if (!stripHtml(content) && !summary.trim()) {
      setError('Isi artikel atau ringkasan wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      let res;
      if (isRevisionMode && targetArticleId) {
        res = await api.submitUpdate({
          article_id: targetArticleId,
          title: title.trim(),
          game: game.trim(),
          summary: summary.trim(),
          content,
        });
      } else {
        res = await api.userSubmitArticle({
          draft_id: draftIdParam ? Number(draftIdParam) : 0,
          title: title.trim(),
          category_id: categoryId ? Number(categoryId) : null,
          game: game.trim(),
          thumbnail: thumbnail.trim(),
          summary: summary.trim(),
          content,
          status: targetStatus, // 'draft' atau 'pending'
        });
      }

      setSuccessMsg(res.message || 'Berhasil!');
      setTimeout(() => {
        navigate('/akun');
      }, 700);
    } catch (err) {
      setError(err.message || 'Gagal mengirim kontribusi.');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return <p className="state">Memuat editor kontribusi…</p>;
  }

  return (
    <section className="wrap" style={{ maxWidth: '920px', margin: '1.75rem auto 3rem auto' }}>
      <div className="cms-editor-wrapper">
        <div className="cms-editor-header">
          <div>
            <span className="cms-editor-kicker">KONTRIBUSI KOMUNITAS ESPORTWIKI</span>
            <h2>
              {isRevisionMode
                ? 'Edit / Ajukan Revisi Artikel'
                : draftIdParam
                ? 'Edit Draft Artikel'
                : 'Buat Artikel Baru'}
            </h2>
            <p style={{ margin: '0.35rem 0 0 0', fontSize: '0.86rem', color: '#94a3b8' }}>
              Masuk sebagai <strong>{user?.name}</strong>. Seluruh artikel baru dan revisi akan ditinjau oleh Admin sebelum diterbitkan.
            </p>
          </div>
          <Link to="/akun" className="btn-preview-outline" style={{ textDecoration: 'none' }}>
            ← Kembali ke Kontribusi Saya
          </Link>
        </div>

        {error && <div className="cms-alert cms-alert-error">{error}</div>}
        {successMsg && <div className="cms-alert cms-alert-success">{successMsg}</div>}

        <div className="cms-editor-form">
          <div className="cms-grid-two">
            <div className="form-group">
              <label>Judul Artikel <span className="req">*</span></label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul artikel atau berita esports…"
              />
            </div>

            <div className="form-group">
              <label>Kategori Artikel <span className="req">*</span></label>
              <select value={categoryId} onChange={handleCategoryChange}>
                <option value="">-- Pilih Kategori --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!isRevisionMode && (
            <div className="form-group">
              <label>URL Gambar Sampul / Thumbnail (Opsional)</label>
              <input
                type="text"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
                placeholder="https://example.com/gambar.jpg"
              />
            </div>
          )}

          <div className="form-group">
            <label>Ringkasan Artikel</label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Ringkasan singkat artikel…"
            />
          </div>

          <div className="form-group">
            <label>Isi Artikel <span className="req">*</span></label>
            <RichTextEditor value={content} onChange={setContent} />
          </div>

          <div className="cms-action-bar">
            {!isRevisionMode && (
              <button
                type="button"
                className="btn-draft"
                disabled={loading}
                onClick={() => handleSubmit('draft')}
              >
                💾 Simpan Draft
              </button>
            )}
            <button
              type="button"
              className="btn-publish"
              disabled={loading}
              onClick={() => handleSubmit('pending')}
            >
              {loading
                ? 'Mengirim…'
                : isRevisionMode
                ? '📤 Kirim Usulan Revisi ke Admin'
                : '📤 Kirim untuk Persetujuan Admin'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
