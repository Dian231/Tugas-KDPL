import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../api';
import { notifyArticlesUpdated } from '../utils/articleSync';
import './PendingApproval.css';

<<<<<<< HEAD
const PATHS = {
  refresh: <><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  check: <path d="M5 12l5 5 9-10" />,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5l4 4L8 20l-5 1 1-5z" /></>,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  doc: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  alert: <><path d="M12 3l10 18H2z" /><path d="M12 10v4M12 17.5h.01" /></>,
  inbox: <><path d="M3 13l3-8h12l3 8v6H3z" /><path d="M3 13h5l1 3h6l1-3h5" /></>,
  circleCheck: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>,
};

function Icon({ name, size = 16 }) {
  return (
    <svg
      className="pa-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

=======
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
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
<<<<<<< HEAD
  const [previewTab, setPreviewTab] = useState('document');

  const [confirmApprove, setConfirmApprove] = useState(null);
  const [confirmReject, setConfirmReject] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [confirmRevision, setConfirmRevision] = useState(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [toast, setToast] = useState(null);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  const fetchArticles = async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    try {
      const res = await api.pendingArticles();
      const items = res.drafts || [];
      setDrafts(items);
      if (res.stats) {
        setStats(res.stats);
      } else {
<<<<<<< HEAD
        setStats((prev) => ({ ...prev, pending: items.length }));
=======
        setStats(prev => ({ ...prev, pending: items.length }));
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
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

<<<<<<< HEAD
  const gameCategories = useMemo(() => {
    const set = new Set();
    drafts.forEach((d) => {
=======
  // Distinct game categories for filter
  const gameCategories = useMemo(() => {
    const set = new Set();
    drafts.forEach(d => {
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
      if (d.game && d.game.trim()) set.add(d.game.trim());
    });
    return Array.from(set);
  }, [drafts]);

<<<<<<< HEAD
  const filteredDrafts = useMemo(() => {
    return drafts.filter((d) => {
=======
  // Filtered drafts
  const filteredDrafts = useMemo(() => {
    return drafts.filter(d => {
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
      const q = search.toLowerCase();
      const matchSearch =
        (d.title && d.title.toLowerCase().includes(q)) ||
        (d.author && d.author.toLowerCase().includes(q)) ||
        (d.summary && d.summary.toLowerCase().includes(q));
<<<<<<< HEAD
      const matchGame = selectedGame === 'ALL' || d.game === selectedGame;
      const matchStatus = selectedStatus === 'ALL' || (d.status || 'pending') === selectedStatus;
=======

      const matchGame = selectedGame === 'ALL' || d.game === selectedGame;
      const matchStatus = selectedStatus === 'ALL' || (d.status || 'pending') === selectedStatus;

>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
      return matchSearch && matchGame && matchStatus;
    });
  }, [drafts, search, selectedGame, selectedStatus]);

<<<<<<< HEAD
=======
  // Reset filters
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  const handleResetFilters = () => {
    setSearch('');
    setSelectedGame('ALL');
    setSelectedStatus('ALL');
  };

<<<<<<< HEAD
  // 1. APPROVE
=======
  // 1. APPROVE ACTION
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  const handleApprove = async () => {
    if (!confirmApprove) return;
    setActionLoading(true);
    try {
      await api.approveUpdate({ id: confirmApprove.id, update_id: confirmApprove.id });
      notifyArticlesUpdated();
<<<<<<< HEAD
      setDrafts((prev) => prev.filter((item) => item.id !== confirmApprove.id));
      setStats((prev) => ({
        ...prev,
        pending: Math.max(0, prev.pending - 1),
        approved: prev.approved + 1,
=======
      setDrafts(prev => prev.filter(item => item.id !== confirmApprove.id));
      setStats(prev => ({
        ...prev,
        pending: Math.max(0, prev.pending - 1),
        approved: prev.approved + 1
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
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

<<<<<<< HEAD
  // 2. REJECT
=======
  // 2. REJECT ACTION
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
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
<<<<<<< HEAD
        reason: rejectReason.trim(),
      });
      setDrafts((prev) => prev.filter((item) => item.id !== confirmReject.id));
      setStats((prev) => ({
        ...prev,
        pending: Math.max(0, prev.pending - 1),
        rejected: prev.rejected + 1,
=======
        reason: rejectReason.trim()
      });
      setDrafts(prev => prev.filter(item => item.id !== confirmReject.id));
      setStats(prev => ({
        ...prev,
        pending: Math.max(0, prev.pending - 1),
        rejected: prev.rejected + 1
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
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

<<<<<<< HEAD
  // 3. REVISION
=======
  // 3. REVISION ACTION
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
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
<<<<<<< HEAD
        note: revisionNote.trim(),
=======
        note: revisionNote.trim()
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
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

<<<<<<< HEAD
=======
  const getGameBadgeColor = (gameName = '') => {
    const g = gameName.toLowerCase();
    if (g.includes('valorant')) return 'game-badge-valorant';
    if (g.includes('mobile') || g.includes('mlbb')) return 'game-badge-mlbb';
    if (g.includes('dota')) return 'game-badge-dota';
    if (g.includes('cs') || g.includes('counter')) return 'game-badge-cs';
    if (g.includes('pubg')) return 'game-badge-pubg';
    return 'game-badge-default';
  };

>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  if (loading) {
    return (
      <div className="pending-loading-container">
        <div className="pending-spinner"></div>
<<<<<<< HEAD
        <p>Memuat antrean persetujuan…</p>
=======
        <p>Memuat sistem moderasi persetujuan artikel…</p>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
      </div>
    );
  }

<<<<<<< HEAD
  const hasFilter = search || selectedGame !== 'ALL' || selectedStatus !== 'ALL';

  const statItems = [
    { key: 'pending', value: stats.pending, label: 'Menunggu persetujuan', color: '#ff4d00' },
    { key: 'approved', value: stats.approved, label: 'Disetujui', color: '#3fb950' },
    { key: 'rejected', value: stats.rejected, label: 'Ditolak', color: '#e04c4c' },
  ];

  return (
    <div className="pending-moderation-wrapper">
      {toast && (
        <div className={`pending-toast pending-toast-${toast.type}`}>
          <Icon name={toast.type === 'success' ? 'circleCheck' : 'alert'} size={18} />
          <span>{toast.text}</span>
          <button className="pending-toast-close" onClick={() => setToast(null)} aria-label="Tutup">
            <Icon name="x" size={14} />
          </button>
        </div>
      )}

      {/* Header */}
      <header className="moderation-header">
        <div>
          <div className="moderation-breadcrumb">
            <span>Admin CMS</span>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">Moderasi artikel</span>
          </div>
          <h1 className="moderation-title">Menunggu Persetujuan</h1>
          <p className="moderation-subtitle">Tinjau dan terbitkan artikel dari komunitas.</p>
        </div>
        <button
          className={`btn-refresh ${isRefreshing ? 'is-spinning' : ''}`}
          onClick={() => fetchArticles(true)}
          title="Muat ulang data"
        >
          <span className="refresh-icon"><Icon name="refresh" /></span>
          {isRefreshing ? 'Memperbarui…' : 'Segarkan'}
        </button>
      </header>

      {/* Statistik */}
      <div className="stats-dashboard-grid">
        {statItems.map((s) => (
          <div key={s.key} className="stat-item" style={{ '--c': s.color }}>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="moderation-toolbar-panel">
        <div className="toolbar-search-box">
          <span className="search-icon"><Icon name="search" /></span>
          <input
            type="text"
            className="search-input"
            placeholder="Cari judul, penulis, atau kata kunci…"
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
<<<<<<< HEAD
            <button className="clear-search-btn" onClick={() => setSearch('')} aria-label="Hapus pencarian">
              <Icon name="x" size={14} />
            </button>
=======
            <button className="clear-search-btn" onClick={() => setSearch('')}>×</button>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
          )}
        </div>

        <div className="toolbar-filter-group">
<<<<<<< HEAD
          <div className="filter-select-wrapper">
            <label className="filter-label">Game</label>
            <select className="filter-select" value={selectedGame} onChange={(e) => setSelectedGame(e.target.value)}>
              <option value="ALL">Semua ({drafts.length})</option>
              {gameCategories.map((game) => (
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                <option key={game} value={game}>{game}</option>
              ))}
            </select>
          </div>

<<<<<<< HEAD
          <div className="filter-select-wrapper">
            <label className="filter-label">Status</label>
            <select className="filter-select" value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
              <option value="ALL">Semua status</option>
              <option value="pending">Pending review</option>
            </select>
          </div>

          {hasFilter && (
            <button className="btn-reset-filters" onClick={handleResetFilters}>Reset</button>
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
          )}
        </div>
      </div>

<<<<<<< HEAD
      <div className="results-summary-bar">
        <span>
          Menampilkan <strong>{filteredDrafts.length}</strong> dari <strong>{drafts.length}</strong> pengajuan
        </span>
      </div>

      {/* Tabel */}
=======
      {/* Results summary bar */}
      <div className="results-summary-bar">
        <span>Menampilkan <strong>{filteredDrafts.length}</strong> dari <strong>{drafts.length}</strong> pengajuan artikel</span>
      </div>

      {/* 3. Modern Table */}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
      <div className="moderation-table-card">
        <div className="table-responsive-wrapper">
          <table className="esports-moderation-table">
            <thead>
              <tr>
<<<<<<< HEAD
                <th>No</th>
                <th>Judul</th>
                <th>Penulis</th>
                <th>Game</th>
                <th>Diajukan</th>
                <th>Status</th>
                <th className="text-right">Aksi</th>
=======
                <th className="col-no">No.</th>
                <th className="col-title">Judul Artikel</th>
                <th className="col-author">Penulis</th>
                <th className="col-game">Game / Kategori</th>
                <th className="col-date">Tanggal Pengajuan</th>
                <th className="col-status">Status</th>
                <th className="col-actions text-right">Aksi</th>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </tr>
            </thead>
            <tbody>
              {filteredDrafts.map((article, index) => {
<<<<<<< HEAD
                const d = new Date(article.created_at);
                const formattedDate = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
                const formattedTime = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

                return (
                  <tr key={article.id} className="article-row">
                    <td className="col-no-cell">{index + 1}</td>
                    <td>
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                      <div className="title-container">
                        <div className="article-main-title">{article.title}</div>
                        {article.summary && (
                          <div className="article-summary-snippet">
<<<<<<< HEAD
                            {article.summary.length > 90 ? article.summary.substring(0, 90) + '…' : article.summary}
=======
                            {article.summary.length > 90
                              ? article.summary.substring(0, 90) + '…'
                              : article.summary}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                          </div>
                        )}
                      </div>
                    </td>
<<<<<<< HEAD
                    <td>
                      <div className="author-badge-container">
                        <div className="author-avatar">{(article.author || 'U').charAt(0).toUpperCase()}</div>
                        <div className="author-info">
                          <span className="author-name">{article.author || 'Komunitas'}</span>
                          {article.author_email && <span className="author-email">{article.author_email}</span>}
                        </div>
                      </div>
                    </td>
                    <td><span className="game-pill-badge">{article.game || 'Esports'}</span></td>
                    <td>
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                      <div className="date-wrapper">
                        <span className="date-main">{formattedDate}</span>
                        <span className="date-sub">{formattedTime} WIB</span>
                      </div>
                    </td>
<<<<<<< HEAD
                    <td>
=======
                    <td className="col-status-cell">
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                      <span className="status-badge-pending">
                        <span className="status-dot"></span>
                        Pending
                      </span>
                    </td>
<<<<<<< HEAD
                    <td className="text-right">
                      <div className="action-buttons-group">
                        <button
                          className="btn-action btn-action-detail"
                          onClick={() => { setSelectedDetail(article); setPreviewTab('document'); }}
                          title="Lihat detail"
                        >
                          <Icon name="eye" size={14} /> Detail
                        </button>
                        <button className="btn-action btn-action-approve" onClick={() => setConfirmApprove(article)} title="Setujui & terbitkan">
                          <Icon name="check" size={14} /> Setujui
                        </button>
                        <button
                          className="btn-action btn-action-revision"
                          onClick={() => { setConfirmRevision(article); setRevisionNote(''); }}
                          title="Minta revisi"
                        >
                          <Icon name="edit" size={14} /> Revisi
                        </button>
                        <button
                          className="btn-action btn-action-reject"
                          onClick={() => { setConfirmReject(article); setRejectReason(''); }}
                          title="Tolak artikel"
                        >
                          <Icon name="x" size={14} /> Tolak
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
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
<<<<<<< HEAD
                      <span className="empty-icon"><Icon name="inbox" size={40} /></span>
                      <h3>Tidak ada artikel menunggu</h3>
                      <p>
                        {hasFilter
                          ? 'Tidak ada artikel yang cocok dengan pencarian dan filter.'
                          : 'Semua artikel sudah ditinjau. Antrean bersih.'}
                      </p>
                      {hasFilter && (
                        <button className="btn-reset-filters" onClick={handleResetFilters}>Hapus filter</button>
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

<<<<<<< HEAD
      {/* MODAL 1: DETAIL */}
=======
      {/* ========================================================
          MODAL 1: DETAIL & LIVE PREVIEW ARTIKEL
      ======================================================== */}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
      {selectedDetail && (
        <div className="modal-backdrop-overlay" onClick={() => setSelectedDetail(null)}>
          <div className="modal-content-card preview-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-meta">
<<<<<<< HEAD
                <span className="game-pill-badge">{selectedDetail.game}</span>
                <span className="status-badge-pending">
                  <span className="status-dot"></span>
                  Menunggu persetujuan
                </span>
              </div>
              <button className="modal-close-icon" onClick={() => setSelectedDetail(null)} aria-label="Tutup">
                <Icon name="x" size={18} />
              </button>
            </div>

=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
            <div className="modal-tab-bar">
              <button
                className={`modal-tab-item ${previewTab === 'document' ? 'active' : ''}`}
                onClick={() => setPreviewTab('document')}
              >
<<<<<<< HEAD
                <Icon name="doc" size={15} /> Data & ekstraksi
=======
                📄 Data & Hasil Ekstraksi PDF
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </button>
              <button
                className={`modal-tab-item ${previewTab === 'portal' ? 'active' : ''}`}
                onClick={() => setPreviewTab('portal')}
              >
<<<<<<< HEAD
                <Icon name="globe" size={15} /> Tampilan portal
=======
                🌐 Simulasi Tampilan Portal EsportWiki
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </button>
            </div>

            <div className="modal-body-content">
              {previewTab === 'document' ? (
<<<<<<< HEAD
                <div className="document-detail-view">
                  <h2 className="preview-article-title">{selectedDetail.title}</h2>

=======
                /* TAB 1: Document & Extracted Details */
                <div className="document-detail-view">
                  <h2 className="preview-article-title">{selectedDetail.title}</h2>
                  
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                  <div className="document-metadata-grid">
                    <div className="meta-box">
                      <span className="meta-label">Penulis</span>
                      <span className="meta-value">{selectedDetail.author || 'Komunitas'}</span>
<<<<<<< HEAD
                      {selectedDetail.author_email && <span className="meta-sub">{selectedDetail.author_email}</span>}
                    </div>
                    <div className="meta-box">
                      <span className="meta-label">Game</span>
                      <span className="meta-value">{selectedDetail.game}</span>
                    </div>
                    <div className="meta-box">
                      <span className="meta-label">Tanggal pengajuan</span>
                      <span className="meta-value">
                        {new Date(selectedDetail.created_at).toLocaleDateString('id-ID', {
                          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="extracted-section">
<<<<<<< HEAD
                    <h3 className="section-title">Ringkasan / isi ekstraksi</h3>
=======
                    <h3 className="section-title">Ringkasan / Isi Ekstraksi Dokumen</h3>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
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
<<<<<<< HEAD
=======
                /* TAB 2: Live Portal Preview (VLR / Liquipedia Style) */
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                <div className="portal-live-preview-view">
                  <div className="portal-mock-container">
                    <div className="portal-mock-header">
                      <div className="portal-game-header">
                        <span className="portal-game-tag">ESPORTWIKI / {selectedDetail.game?.toUpperCase()}</span>
                        <span className="portal-publish-date">
<<<<<<< HEAD
                          Diajukan {new Date(selectedDetail.created_at).toLocaleDateString('id-ID')}
=======
                          Diterbitkan {new Date(selectedDetail.created_at).toLocaleDateString('id-ID')}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                        </span>
                      </div>
                      <h1 className="portal-mock-title">{selectedDetail.title}</h1>
                      <div className="portal-author-line">
<<<<<<< HEAD
                        <div className="portal-avatar">{(selectedDetail.author || 'E').charAt(0)}</div>
=======
                        <div className="portal-avatar">
                          {(selectedDetail.author || 'E').charAt(0)}
                        </div>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                        <div>
                          <span className="portal-by">Ditulis oleh </span>
                          <strong className="portal-author-name">{selectedDetail.author || 'Kontributor'}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="portal-mock-body">
<<<<<<< HEAD
                      {selectedDetail.summary ? (
                        selectedDetail.summary.split('\n').map((p, i) => <p key={i}>{p}</p>)
                      ) : (
                        <p>Konten artikel siap diterbitkan setelah persetujuan admin.</p>
                      )}
=======
                      <div className="portal-content-paragraph">
                        {selectedDetail.summary ? (
                          selectedDetail.summary.split('\n').map((p, i) => (
                            <p key={i}>{p}</p>
                          ))
                        ) : (
                          <p>Konten artikel siap diterbitkan setelah persetujuan admin.</p>
                        )}
                      </div>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                    </div>
                  </div>
                </div>
              )}
            </div>

<<<<<<< HEAD
            <div className="modal-footer-bar">
              <div className="footer-left">
                <button className="btn-modal-dismiss" onClick={() => setSelectedDetail(null)}>Tutup</button>
=======
            {/* Modal Action Footer */}
            <div className="modal-footer-bar">
              <div className="footer-left">
                <button
                  className="btn-modal-dismiss"
                  onClick={() => setSelectedDetail(null)}
                >
                  Tutup
                </button>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </div>
              <div className="footer-right">
                <button
                  className="btn-action btn-action-reject"
<<<<<<< HEAD
                  onClick={() => { setConfirmReject(selectedDetail); setRejectReason(''); }}
                >
                  <Icon name="x" size={14} /> Tolak
                </button>
                <button
                  className="btn-action btn-action-revision"
                  onClick={() => { setConfirmRevision(selectedDetail); setRevisionNote(''); }}
                >
                  <Icon name="edit" size={14} /> Minta revisi
                </button>
                <button className="btn-action btn-action-approve" onClick={() => setConfirmApprove(selectedDetail)}>
                  <Icon name="check" size={14} /> Setujui & terbitkan
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

<<<<<<< HEAD
      {/* MODAL 2: SETUJUI */}
      {confirmApprove && (
        <div className="modal-backdrop-overlay" onClick={() => !actionLoading && setConfirmApprove(null)}>
          <div className="modal-content-card dialog-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-icon-header success-icon"><Icon name="circleCheck" size={26} /></div>
            <h3 className="dialog-title">Setujui & terbitkan artikel?</h3>
            <p className="dialog-desc">
              Artikel <strong>"{confirmApprove.title}"</strong> akan langsung diterbitkan dan dapat dibaca semua pengunjung.
            </p>
            <div className="dialog-actions">
              <button className="btn-dialog-cancel" disabled={actionLoading} onClick={() => setConfirmApprove(null)}>Batal</button>
              <button className="btn-dialog-confirm btn-dialog-approve" disabled={actionLoading} onClick={handleApprove}>
                {actionLoading ? 'Memproses…' : 'Ya, terbitkan'}
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </button>
            </div>
          </div>
        </div>
      )}

<<<<<<< HEAD
      {/* MODAL 3: TOLAK */}
      {confirmReject && (
        <div className="modal-backdrop-overlay" onClick={() => !actionLoading && setConfirmReject(null)}>
          <div className="modal-content-card dialog-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-icon-header danger-icon"><Icon name="alert" size={26} /></div>
            <h3 className="dialog-title">Tolak pengajuan artikel</h3>
            <p className="dialog-desc">
              Anda akan menolak <strong>"{confirmReject.title}"</strong>. Cantumkan alasan agar penulis tahu kekurangannya.
            </p>
            <div className="form-group-dialog">
              <label className="dialog-input-label">
                Alasan penolakan <span className="text-required">*</span>
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </label>
              <textarea
                className="dialog-textarea"
                rows="4"
<<<<<<< HEAD
                placeholder="Contoh: Konten belum memenuhi pedoman penulisan atau ada informasi yang belum terverifikasi."
=======
                placeholder="Contoh: Konten artikel belum memenuhi pedoman penulisan EsportWiki atau terdapat informasi yang belum terverifikasi."
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              ></textarea>
            </div>
            <div className="dialog-actions">
<<<<<<< HEAD
              <button className="btn-dialog-cancel" disabled={actionLoading} onClick={() => setConfirmReject(null)}>Batal</button>
              <button className="btn-dialog-confirm btn-dialog-reject" disabled={actionLoading} onClick={handleReject}>
                {actionLoading ? 'Memproses…' : 'Tolak artikel'}
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </button>
            </div>
          </div>
        </div>
      )}

<<<<<<< HEAD
      {/* MODAL 4: REVISI */}
      {confirmRevision && (
        <div className="modal-backdrop-overlay" onClick={() => !actionLoading && setConfirmRevision(null)}>
          <div className="modal-content-card dialog-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-icon-header warning-icon"><Icon name="edit" size={26} /></div>
            <h3 className="dialog-title">Minta revisi artikel</h3>
            <p className="dialog-desc">
              Kirim catatan koreksi kepada penulis untuk <strong>"{confirmRevision.title}"</strong>.
            </p>
            <div className="form-group-dialog">
              <label className="dialog-input-label">
                Catatan revisi <span className="text-required">*</span>
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </label>
              <textarea
                className="dialog-textarea"
                rows="4"
<<<<<<< HEAD
                placeholder="Contoh: Mohon lengkapi data bracket playoff dan perbaiki ejaan nama tim."
=======
                placeholder="Contoh: Mohon lengkapi data bracket babak playoff dan perbaiki ejaan nama tim serta statistik pemain."
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                value={revisionNote}
                onChange={(e) => setRevisionNote(e.target.value)}
              ></textarea>
            </div>
            <div className="dialog-actions">
<<<<<<< HEAD
              <button className="btn-dialog-cancel" disabled={actionLoading} onClick={() => setConfirmRevision(null)}>Batal</button>
              <button className="btn-dialog-confirm btn-dialog-revision" disabled={actionLoading} onClick={handleRevision}>
                {actionLoading ? 'Mengirim…' : 'Kirim catatan'}
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
