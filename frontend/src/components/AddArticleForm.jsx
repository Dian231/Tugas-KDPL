import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { notifyArticlesUpdated } from '../utils/articleSync';
import RichTextEditor from './RichTextEditor';
import './AddArticleForm.css';

function toSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AddArticleForm() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [game, setGame] = useState('');
  const [authorName, setAuthorName] = useState(user?.name || 'Admin');
  const [thumbnail, setThumbnail] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');

  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEditMode);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    api
      .categories()
      .then((res) => {
        const list = res.categories || [];
        setCategories(list);
        if (!isEditMode && list.length > 0) {
          setCategoryId(String(list[0].id));
          setGame(list[0].name);
        }
      })
      .catch(() => {});
  }, [isEditMode]);

  useEffect(() => {
    if (!isEditMode) return;
    setInitialLoading(true);
    api
      .adminArticleDetail(id)
      .then((res) => {
        const a = res.article;
        if (!a) return;
        setTitle(a.title || '');
        setSlug(a.slug || '');
        setSlugTouched(true);
        setCategoryId(a.category_id ? String(a.category_id) : '');
        setGame(a.game || '');
        setAuthorName(a.author_name || a.author || user?.name || 'Admin');
        setThumbnail(a.thumbnail || '');
        setSummary(a.summary || '');
        setContent(a.content || a.summary || '');
      })
      .catch((err) => setError(err.message || 'Gagal memuat data artikel.'))
      .finally(() => setInitialLoading(false));
  }, [id, isEditMode, user?.name]);

  const handleTitleChange = (val) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(toSlug(val));
    }
  };

  const handleCategoryChange = (e) => {
    const val = e.target.value;
    setCategoryId(val);
    const found = categories.find((c) => String(c.id) === val);
    if (found) setGame(found.name);
  };

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setError('Format gambar sampul harus JPG, PNG, WEBP, atau GIF.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran gambar sampul maksimal 2 MB.');
      return;
    }

    setUploadingThumb(true);
    try {
      const res = await api.uploadThumbnail(file);
      setThumbnail(res.url);
    } catch (err) {
      setError(err.message || 'Gagal mengunggah thumbnail.');
    } finally {
      setUploadingThumb(false);
      e.target.value = '';
    }
  };

  const stripHtml = (html) => {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    return (doc.body.textContent || '').trim();
  };

  const sanitizePreviewHtml = (html) => {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    doc.querySelectorAll('script, style, iframe, object, embed, form, input, button, svg').forEach((el) => el.remove());
    doc.body.querySelectorAll('*').forEach((el) => {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || name === 'style') {
          el.removeAttribute(attr.name);
        } else if (name === 'href') {
          const val = attr.value.trim().toLowerCase();
          if (/^(javascript|vbscript|data):/.test(val)) {
            el.setAttribute('href', '#');
          }
        }
      }
    });
    return doc.body.innerHTML;
  };

  const handleSave = async (targetStatus) => {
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
    const plainBody = stripHtml(content);
    if (!plainBody && !summary.trim()) {
      setError('Isi artikel atau ringkasan wajib diisi.');
      return;
    }

    const payload = {
      title: title.trim(),
      slug: (slug.trim() || toSlug(title)),
      category_id: categoryId ? Number(categoryId) : null,
      game: game.trim(),
      author_name: authorName.trim() || user?.name || 'Admin',
      thumbnail: thumbnail.trim(),
      summary: summary.trim(),
      content,
      status: targetStatus,
    };

    setLoading(true);
    try {
      let res;
      if (isEditMode) {
        res = await api.updateArticle({ id: Number(id), ...payload });
      } else {
        res = await api.createArticle(payload);
      }

      if (targetStatus === 'published') {
        notifyArticlesUpdated();
      }
      setSuccessMsg(res.message || 'Berhasil disimpan!');

      setTimeout(() => {
        navigate(targetStatus === 'published' ? '/admin/published' : '/admin/drafts');
      }, 600);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan artikel.');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return <p style={{ padding: '2rem', color: '#cbd5e1' }}>Memuat editor artikel…</p>;
  }

  return (
    <div className="cms-editor-wrapper">
      <div className="cms-editor-header">
        <div>
          <span className="cms-editor-kicker">ESPORTWIKI CMS EDITOR</span>
          <h2>{isEditMode ? 'Edit Artikel' : 'Tambah Artikel Baru'}</h2>
        </div>
        <button
          type="button"
          className="btn-preview-outline"
          onClick={() => setShowPreview(true)}
        >
          👁️ Pratinjau Artikel
        </button>
      </div>

      {error && <div className="cms-alert cms-alert-error">{error}</div>}
      {successMsg && <div className="cms-alert cms-alert-success">{successMsg}</div>}

      <div className="cms-editor-form">
        <div className="cms-grid-two">
          <div className="form-group">
            <label>Judul Artikel <span className="req">*</span></label>
            <input
              type="text"
              placeholder="Contoh: RRQ Hoshi Resmi Umumkan Roster MPL ID Season 15"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Slug URL (Otomatis)</label>
            <div className="slug-input-group">
              <span className="slug-prefix">/article/</span>
              <input
                type="text"
                placeholder="judul-artikel-anda"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(toSlug(e.target.value));
                }}
              />
            </div>
          </div>
        </div>

        <div className="cms-grid-two">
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

          <div className="form-group">
            <label>Nama Penulis</label>
            <input
              type="text"
              placeholder="Nama penulis"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
            />
          </div>
        </div>

        {/* Thumbnail Upload & URL */}
        <div className="form-group">
          <label>Thumbnail / Gambar Sampul (Opsional)</label>
          <div className="thumbnail-row">
            <input
              type="text"
              placeholder="Tempel URL gambar (https://...) atau unggah file di samping"
              value={thumbnail}
              onChange={(e) => setThumbnail(e.target.value)}
            />
            <label className="btn-upload-thumb">
              {uploadingThumb ? 'Mengunggah…' : '📷 Unggah Gambar'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleThumbnailUpload}
                hidden
              />
            </label>
            {thumbnail && (
              <button
                type="button"
                className="btn-clear-thumb"
                onClick={() => setThumbnail('')}
              >
                Hapus
              </button>
            )}
          </div>
          {thumbnail && (
            <div className="thumb-preview-box">
              <img src={thumbnail} alt="Preview thumbnail" />
            </div>
          )}
        </div>

        {/* Ringkasan */}
        <div className="form-group">
          <label>Ringkasan Artikel (Excerpt)</label>
          <textarea
            rows={3}
            placeholder="Ringkasan singkat artikel yang akan tampil di kartu berita halaman utama…"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </div>

        {/* Rich Text Editor */}
        <div className="form-group">
          <label>Isi Artikel <span className="req">*</span></label>
          <RichTextEditor value={content} onChange={setContent} />
        </div>

        {/* Action Buttons */}
        <div className="cms-action-bar">
          <button
            type="button"
            className="btn-draft"
            disabled={loading}
            onClick={() => handleSave('draft')}
          >
            💾 Simpan Draft
          </button>
          <button
            type="button"
            className="btn-preview-outline"
            disabled={loading}
            onClick={() => setShowPreview(true)}
          >
            👁️ Pratinjau Artikel
          </button>
          <button
            type="button"
            className="btn-publish"
            disabled={loading}
            onClick={() => handleSave('published')}
          >
            {loading ? 'Memproses…' : '🚀 Publikasikan Artikel'}
          </button>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="cms-preview-overlay" onClick={() => setShowPreview(false)}>
          <div className="cms-preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cms-preview-top">
              <span>PRATINJAU TAMPILAN PUBLIK</span>
              <button type="button" onClick={() => setShowPreview(false)}>✕</button>
            </div>
            <div className="cms-preview-body">
              <span className="cms-preview-cat">{game || 'Esports'}</span>
              <h1>{title || 'Judul Artikel Anda'}</h1>
              <p className="cms-preview-meta">
                Oleh <strong>{authorName || 'Admin'}</strong> • {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              {thumbnail && (
                <img src={thumbnail} alt={title} className="cms-preview-cover" />
              )}
              {summary && <p className="cms-preview-lead">{summary}</p>}
              <div
                className="cms-preview-html"
                dangerouslySetInnerHTML={{ __html: sanitizePreviewHtml(content || '<p>Belum ada isi artikel.</p>') }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
