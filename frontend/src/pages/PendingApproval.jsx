import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../api';
import { notifyArticlesUpdated } from '../utils/articleSync';
import './PendingApproval.css';

export default function PendingApproval() {
  const [drafts, setDrafts] = useState([]);
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedGame, setSelectedGame] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  // Modals & Dialogs
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [previewTab, setPreviewTab] = useState('document'); // 'document' | 'portal'
  
  // Action Modals State
  const [confirmApprove, setConfirmApprove] = useState(null); // article object
  const [confirmReject, setConfirmReject] = useState(null); // article object
  const [rejectReason, setRejectReason] = useState('');
  const [confirmRevision, setConfirmRevision] = useState(null); // article object
  const [revisionNote, setRevisionNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Toast notification
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', text: '' }

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Fetch pending drafts & stats
  const fetchArticles = async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    try {
      const res = await api.pendingArticles();
      const items = res.drafts || [];
      setDrafts(items);
      if (res.stats) {
        setStats(res.stats);
      } else {
        setStats(prev => ({ ...prev, pending: items.length }));
      }
    } catch (e) {
      console.error(e);
      showToast('error', e.message || 'Gagal mengambil data artikel.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  // Distinct game categories for filter
  const gameCategories = useMemo(() => {
    const set = new Set();
    drafts.forEach(d => {
      if (d.game && d.game.trim()) set.add(d.game.trim());
    });
    return Array.from(set);
  }, [drafts]);

  // Filtered drafts
  const filteredDrafts = useMemo(() => {
    return drafts.filter(d => {
      const q = search.toLowerCase();
      const matchSearch =
        (d.title && d.title.toLowerCase().includes(q)) ||
        (d.author && d.author.toLowerCase().includes(q)) ||
        (d.summary && d.summary.toLowerCase().includes(q));

      const matchGame = selectedGame === 'ALL' || d.game === selectedGame;
      const matchStatus = selectedStatus === 'ALL' || (d.status || 'pending') === selectedStatus;

      return matchSearch && matchGame && matchStatus;
    });
  }, [drafts, search, selectedGame, selectedStatus]);

  // Reset filters
  const handleResetFilters = () => {
    setSearch('');
    setSelectedGame('ALL');
    setSelectedStatus('ALL');
  };

  // 1. APPROVE ACTION
  const handleApprove = async () => {
    if (!confirmApprove) return;
    setActionLoading(true);
    try {
      await api.approveUpdate({ id: confirmApprove.id, update_id: confirmApprove.id });
      notifyArticlesUpdated();
      setDrafts(prev => prev.filter(item => item.id !== confirmApprove.id));
      setStats(prev => ({
        ...prev,
        pending: Math.max(0, prev.pending - 1),
        approved: prev.approved + 1
      }));
      showToast('success', `Artikel "${confirmApprove.title}" berhasil disetujui & diterbitkan!`);
      if (selectedDetail && selectedDetail.id === confirmApprove.id) {
        setSelectedDetail(null);
      }
      setConfirmApprove(null);
    } catch (err) {
      showToast('error', err.message || 'Gagal menyetujui artikel.');
    } finally {
      setActionLoading(false);
    }
  };

  // 2. REJECT ACTION
  const handleReject = async () => {
    if (!confirmReject) return;
    if (!rejectReason.trim()) {
      alert('Alasan penolakan wajib diisi!');
      return;
    }
    setActionLoading(true);
    try {
      await api.rejectUpdate({
        id: confirmReject.id,
        update_id: confirmReject.id,
        reason: rejectReason.trim()
      });
      setDrafts(prev => prev.filter(item => item.id !== confirmReject.id));
      setStats(prev => ({
        ...prev,
        pending: Math.max(0, prev.pending - 1),
        rejected: prev.rejected + 1
      }));
      showToast('success', `Artikel "${confirmReject.title}" telah ditolak.`);
      if (selectedDetail && selectedDetail.id === confirmReject.id) {
        setSelectedDetail(null);
      }
      setConfirmReject(null);
      setRejectReason('');
    } catch (err) {
      showToast('error', err.message || 'Gagal menolak artikel.');
    } finally {
      setActionLoading(false);
    }
  };

  // 3. REVISION ACTION
  const handleRevision = async () => {
    if (!confirmRevision) return;
    if (!revisionNote.trim()) {
      alert('Catatan revisi wajib diisi!');
      return;
    }
    setActionLoading(true);
    try {
      await api.requestRevision({
        id: confirmRevision.id,
        update_id: confirmRevision.id,
        note: revisionNote.trim()
      });
      showToast('success', `Catatan revisi untuk "${confirmRevision.title}" berhasil dikirim ke penulis.`);
      setConfirmRevision(null);
      setRevisionNote('');
    } catch (err) {
      showToast('error', err.message || 'Gagal mengirim catatan revisi.');
    } finally {
      setActionLoading(false);
    }
  };

  const getGameBadgeColor = (gameName = '') => {
    const g = gameName.toLowerCase();
    if (g.includes('valorant')) return 'game-badge-valorant';
    if (g.includes('mobile') || g.includes('mlbb')) return 'game-badge-mlbb';
    if (g.includes('dota')) return 'game-badge-dota';
    if (g.includes('cs') || g.includes('counter')) return 'game-badge-cs';
    if (g.includes('pubg')) return 'game-badge-pubg';
    return 'game-badge-default';
  };

  if (loading) {
    return (
      <div className="pending-loading-container">
        <div className="pending-spinner"></div>
        <p>Memuat sistem moderasi persetujuan artikel…</p>
      </div>
    );
  }

  return (
    <div className="pending-moderation-wrapper">
      {/* Toast Notification */}
      {toast && (
        <div className={`pending-toast pending-toast-${toast.type}`}>
          <span>{toast.type === 'success' ? '✅' : '⚠️'}</span>
          <span>{toast.text}</span>
          <button className="pending-toast-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      {/* Page Header */}
      <div className="moderation-header">
        <div>
          <div className="moderation-breadcrumb">
            <span>ADMIN CMS</span>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">MODERASI ARTIKEL</span>
          </div>
          <h1 className="moderation-title">Menunggu Persetujuan</h1>
          <p className="moderation-subtitle">
            Tinjau, moderasi, dan kelola penerbitan artikel esports komunitas EsportWiki.
          </p>
        </div>
        <div className="header-actions">
          <button
            className={`btn-refresh ${isRefreshing ? 'is-spinning' : ''}`}
            onClick={() => fetchArticles(true)}
            title="Muat Ulang Data"
          >
            <span className="refresh-icon">🔄</span>
            {isRefreshing ? 'Memperbarui…' : 'Segarkan Data'}
          </button>
        </div>
      </div>

      {/* 1. Dashboard Statistik */}
      <div className="stats-dashboard-grid">
        {/* Card: Pending */}
        <div className="stat-card stat-pending">
          <div className="stat-card-header">
            <div className="stat-icon-box stat-icon-pending">⏳</div>
            <span className="stat-pill stat-pill-pending">Perlu Tindakan</span>
          </div>
          <div className="stat-value">{stats.pending}</div>
          <div className="stat-label">Menunggu Persetujuan</div>
          <div className="stat-footer-text">Artikel siap ditinjau & diterbitkan</div>
        </div>

        {/* Card: Approved */}
        <div className="stat-card stat-approved">
          <div className="stat-card-header">
            <div className="stat-icon-box stat-icon-approved">✅</div>
            <span className="stat-pill stat-pill-approved">Telah Terbit</span>
          </div>
          <div className="stat-value">{stats.approved}</div>
          <div className="stat-label">Artikel Disetujui</div>
          <div className="stat-footer-text">Ditampilkan di portal publik</div>
        </div>

        {/* Card: Rejected */}
        <div className="stat-card stat-rejected">
          <div className="stat-card-header">
            <div className="stat-icon-box stat-icon-rejected">❌</div>
            <span className="stat-pill stat-pill-rejected">Ditolak</span>
          </div>
          <div className="stat-value">{stats.rejected}</div>
          <div className="stat-label">Artikel Ditolak</div>
          <div className="stat-footer-text">Tidak memenuhi standar konten</div>
        </div>
      </div>

      {/* 2. Filter & Toolbar */}
      <div className="moderation-toolbar-panel">
        <div className="toolbar-search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Cari judul artikel, penulis, atau kata kunci…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button className="clear-search-btn" onClick={() => setSearch('')}>×</button>
          )}
        </div>

        <div className="toolbar-filter-group">
          {/* Filter Game */}
          <div className="filter-select-wrapper">
            <label className="filter-label">Kategori Game:</label>
            <select
              className="filter-select"
              value={selectedGame}
              onChange={(e) => setSelectedGame(e.target.value)}
            >
              <option value="ALL">Semua Game ({drafts.length})</option>
              {gameCategories.map(game => (
                <option key={game} value={game}>{game}</option>
              ))}
            </select>
          </div>

          {/* Filter Status */}
          <div className="filter-select-wrapper">
            <label className="filter-label">Status:</label>
            <select
              className="filter-select"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="ALL">Semua Status</option>
              <option value="pending">Pending Review</option>
            </select>
          </div>

          {(search || selectedGame !== 'ALL' || selectedStatus !== 'ALL') && (
            <button className="btn-reset-filters" onClick={handleResetFilters}>
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Results summary bar */}
      <div className="results-summary-bar">
        <span>Menampilkan <strong>{filteredDrafts.length}</strong> dari <strong>{drafts.length}</strong> pengajuan artikel</span>
      </div>

      {/* 3. Modern Table */}
      <div className="moderation-table-card">
        <div className="table-responsive-wrapper">
          <table className="esports-moderation-table">
            <thead>
              <tr>
                <th className="col-no">No.</th>
                <th className="col-title">Judul Artikel</th>
                <th className="col-author">Penulis</th>
                <th className="col-game">Game / Kategori</th>
                <th className="col-date">Tanggal Pengajuan</th>
                <th className="col-status">Status</th>
                <th className="col-actions text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredDrafts.map((article, index) => {
                const badgeColorClass = getGameBadgeColor(article.game);
                const formattedDate = new Date(article.created_at).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                });
                const formattedTime = new Date(article.created_at).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit'
                });

                return (
                  <tr key={article.id} className="article-row">
                    <td className="col-no-cell font-mono">{index + 1}</td>
                    <td className="col-title-cell">
                      <div className="title-container">
                        <div className="article-main-title">{article.title}</div>
                        {article.summary && (
                          <div className="article-summary-snippet">
                            {article.summary.length > 90
                              ? article.summary.substring(0, 90) + '…'
                              : article.summary}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="col-author-cell">
                      <div className="author-badge-container">
                        <div className="author-avatar">
                          {(article.author || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div className="author-info">
                          <span className="author-name">{article.author || 'Komunitas'}</span>
                          {article.author_email && (
                            <span className="author-email">{article.author_email}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="col-game-cell">
                      <span className={`game-pill-badge ${badgeColorClass}`}>
                        {article.game || 'Esports'}
                      </span>
                    </td>
                    <td className="col-date-cell">
                      <div className="date-wrapper">
                        <span className="date-main">{formattedDate}</span>
                        <span className="date-sub">{formattedTime} WIB</span>
                      </div>
                    </td>
                    <td className="col-status-cell">
                      <span className="status-badge-pending">
                        <span className="status-dot"></span>
                        Pending
                      </span>
                    </td>
                    <td className="col-actions-cell text-right">
                      <div className="action-buttons-group">
                        <button
                          className="btn-action btn-action-detail"
                          onClick={() => {
                            setSelectedDetail(article);
                            setPreviewTab('document');
                          }}
                          title="Lihat Detail & Ekstraksi PDF"
                        >
                          👁️ Detail
                        </button>
                        <button
                          className="btn-action btn-action-approve"
                          onClick={() => setConfirmApprove(article)}
                          title="Setujui & Terbitkan Artikel"
                        >
                          ✓ Setujui
                        </button>
                        <button
                          className="btn-action btn-action-revision"
                          onClick={() => {
                            setConfirmRevision(article);
                            setRevisionNote('');
                          }}
                          title="Minta Revisi kepada Penulis"
                        >
                          ✏️ Revisi
                        </button>
                        <button
                          className="btn-action btn-action-reject"
                          onClick={() => {
                            setConfirmReject(article);
                            setRejectReason('');
                          }}
                          title="Tolak Artikel"
                        >
                          ✕ Tolak
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredDrafts.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-moderation-state">
                    <div className="empty-state-content">
                      <span className="empty-icon">📂</span>
                      <h3>Tidak Ada Artikel Menunggu Persetujuan</h3>
                      <p>
                        {search || selectedGame !== 'ALL' || selectedStatus !== 'ALL'
                          ? 'Tidak ditemukan artikel yang sesuai dengan kriteria pencarian dan filter.'
                          : 'Semua artikel telah selesai ditinjau. Antrean moderasi bersih!'}
                      </p>
                      {(search || selectedGame !== 'ALL' || selectedStatus !== 'ALL') && (
                        <button className="btn-reset-filters" onClick={handleResetFilters}>
                          Hapus Filter
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================
          MODAL 1: DETAIL & LIVE PREVIEW ARTIKEL
      ======================================================== */}
      {selectedDetail && (
        <div className="modal-backdrop-overlay" onClick={() => setSelectedDetail(null)}>
          <div className="modal-content-card preview-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-meta">
                <span className={`game-pill-badge ${getGameBadgeColor(selectedDetail.game)}`}>
                  {selectedDetail.game}
                </span>
                <span className="status-badge-pending">
                  <span className="status-dot"></span>
                  Menunggu Persetujuan
                </span>
              </div>
              <button className="modal-close-icon" onClick={() => setSelectedDetail(null)}>✕</button>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="modal-tab-bar">
              <button
                className={`modal-tab-item ${previewTab === 'document' ? 'active' : ''}`}
                onClick={() => setPreviewTab('document')}
              >
                📄 Data & Hasil Ekstraksi PDF
              </button>
              <button
                className={`modal-tab-item ${previewTab === 'portal' ? 'active' : ''}`}
                onClick={() => setPreviewTab('portal')}
              >
                🌐 Simulasi Tampilan Portal EsportWiki
              </button>
            </div>

            <div className="modal-body-content">
              {previewTab === 'document' ? (
                /* TAB 1: Document & Extracted Details */
                <div className="document-detail-view">
                  <h2 className="preview-article-title">{selectedDetail.title}</h2>
                  
                  <div className="document-metadata-grid">
                    <div className="meta-box">
                      <span className="meta-label">Penulis</span>
                      <span className="meta-value">{selectedDetail.author || 'Komunitas'}</span>
                      {selectedDetail.author_email && (
                        <span className="meta-sub">{selectedDetail.author_email}</span>
                      )}
                    </div>
                    <div className="meta-box">
                      <span className="meta-label">Game / Kategori</span>
                      <span className="meta-value">{selectedDetail.game}</span>
                    </div>
                    <div className="meta-box">
                      <span className="meta-label">Tanggal Pengajuan</span>
                      <span className="meta-value">
                        {new Date(selectedDetail.created_at).toLocaleDateString('id-ID', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="extracted-section">
                    <h3 className="section-title">Ringkasan / Isi Ekstraksi Dokumen</h3>
                    <div className="extracted-text-box">
                      {(selectedDetail.content || selectedDetail.summary) ? (
                        <div className="article-body-rendered">
                          {(selectedDetail.content || selectedDetail.summary).split('\n').map((paragraph, idx) => (
                            <p key={idx}>{paragraph}</p>
                          ))}
                        </div>
                      ) : (
                        <p className="empty-text-note">Tidak ada teks ringkasan tersedia.</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* TAB 2: Live Portal Preview (VLR / Liquipedia Style) */
                <div className="portal-live-preview-view">
                  <div className="portal-mock-container">
                    <div className="portal-mock-header">
                      <div className="portal-game-header">
                        <span className="portal-game-tag">ESPORTWIKI / {selectedDetail.game?.toUpperCase()}</span>
                        <span className="portal-publish-date">
                          Diterbitkan {new Date(selectedDetail.created_at).toLocaleDateString('id-ID')}
                        </span>
                      </div>
                      <h1 className="portal-mock-title">{selectedDetail.title}</h1>
                      <div className="portal-author-line">
                        <div className="portal-avatar">
                          {(selectedDetail.author || 'E').charAt(0)}
                        </div>
                        <div>
                          <span className="portal-by">Ditulis oleh </span>
                          <strong className="portal-author-name">{selectedDetail.author || 'Kontributor'}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="portal-mock-body">
                      <div className="portal-content-paragraph">
                        {selectedDetail.summary ? (
                          selectedDetail.summary.split('\n').map((p, i) => (
                            <p key={i}>{p}</p>
                          ))
                        ) : (
                          <p>Konten artikel siap diterbitkan setelah persetujuan admin.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Action Footer */}
            <div className="modal-footer-bar">
              <div className="footer-left">
                <button
                  className="btn-modal-dismiss"
                  onClick={() => setSelectedDetail(null)}
                >
                  Tutup
                </button>
              </div>
              <div className="footer-right">
                <button
                  className="btn-action btn-action-reject"
                  onClick={() => {
                    setConfirmReject(selectedDetail);
                    setRejectReason('');
                  }}
                >
                  ✕ Tolak Artikel
                </button>
                <button
                  className="btn-action btn-action-revision"
                  onClick={() => {
                    setConfirmRevision(selectedDetail);
                    setRevisionNote('');
                  }}
                >
                  ✏️ Minta Revisi
                </button>
                <button
                  className="btn-action btn-action-approve"
                  onClick={() => setConfirmApprove(selectedDetail)}
                >
                  ✓ Setujui & Terbitkan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 2: KONFIRMASI SETUJUI & TERBITKAN
      ======================================================== */}
      {confirmApprove && (
        <div className="modal-backdrop-overlay" onClick={() => !actionLoading && setConfirmApprove(null)}>
          <div className="modal-content-card dialog-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-icon-header success-icon">✅</div>
            <h3 className="dialog-title">Setujui & Terbitkan Artikel?</h3>
            <p className="dialog-desc">
              Artikel <strong>"{confirmApprove.title}"</strong> akan langsung berstatus diterbitkan 
              dan dapat diakses oleh seluruh pengunjung pada portal EsportWiki.
            </p>
            <div className="dialog-actions">
              <button
                className="btn-dialog-cancel"
                disabled={actionLoading}
                onClick={() => setConfirmApprove(null)}
              >
                Batal
              </button>
              <button
                className="btn-dialog-confirm btn-dialog-approve"
                disabled={actionLoading}
                onClick={handleApprove}
              >
                {actionLoading ? 'Memproses…' : 'Ya, Setujui & Terbitkan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 3: KONFIRMASI TOLAK ARTIKEL
      ======================================================== */}
      {confirmReject && (
        <div className="modal-backdrop-overlay" onClick={() => !actionLoading && setConfirmReject(null)}>
          <div className="modal-content-card dialog-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-icon-header danger-icon">⚠️</div>
            <h3 className="dialog-title">Tolak Pengajuan Artikel</h3>
            <p className="dialog-desc">
              Anda akan menolak artikel <strong>"{confirmReject.title}"</strong>. 
              Alasan penolakan wajib dicantumkan agar penulis memahami kekurangannya.
            </p>
            <div className="form-group-dialog">
              <label className="dialog-input-label">
                Alasan Penolakan <span className="text-required">*</span>:
              </label>
              <textarea
                className="dialog-textarea"
                rows="4"
                placeholder="Contoh: Konten artikel belum memenuhi pedoman penulisan EsportWiki atau terdapat informasi yang belum terverifikasi."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              ></textarea>
            </div>
            <div className="dialog-actions">
              <button
                className="btn-dialog-cancel"
                disabled={actionLoading}
                onClick={() => setConfirmReject(null)}
              >
                Batal
              </button>
              <button
                className="btn-dialog-confirm btn-dialog-reject"
                disabled={actionLoading}
                onClick={handleReject}
              >
                {actionLoading ? 'Memproses…' : 'Tolak Artikel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 4: KONFIRMASI MINTA REVISI
      ======================================================== */}
      {confirmRevision && (
        <div className="modal-backdrop-overlay" onClick={() => !actionLoading && setConfirmRevision(null)}>
          <div className="modal-content-card dialog-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-icon-header warning-icon">✏️</div>
            <h3 className="dialog-title">Minta Revisi Artikel</h3>
            <p className="dialog-desc">
              Kirimkan instruksi dan catatan koreksi kepada penulis untuk artikel <strong>"{confirmRevision.title}"</strong>.
            </p>
            <div className="form-group-dialog">
              <label className="dialog-input-label">
                Catatan Revisi untuk Penulis <span className="text-required">*</span>:
              </label>
              <textarea
                className="dialog-textarea"
                rows="4"
                placeholder="Contoh: Mohon lengkapi data bracket babak playoff dan perbaiki ejaan nama tim serta statistik pemain."
                value={revisionNote}
                onChange={(e) => setRevisionNote(e.target.value)}
              ></textarea>
            </div>
            <div className="dialog-actions">
              <button
                className="btn-dialog-cancel"
                disabled={actionLoading}
                onClick={() => setConfirmRevision(null)}
              >
                Batal
              </button>
              <button
                className="btn-dialog-confirm btn-dialog-revision"
                disabled={actionLoading}
                onClick={handleRevision}
              >
                {actionLoading ? 'Mengirim…' : 'Kirim Catatan Revisi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
