import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../api';
import './ActivityLog.css';

<<<<<<< HEAD
const fmt = (n) => Number(n ?? 0).toLocaleString('id-ID');

// Posisi tooltip supaya tidak terpotong di tepi grafik
const tipTransform = (pct) =>
  pct < 15 ? 'translate(0, -100%)' : pct > 85 ? 'translate(-100%, -100%)' : 'translate(-50%, -100%)';

=======
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
export default function ActivityLog() {
  // Activity Audit Log States
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ total: 0, today: 0, published: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Website Analytics States
  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsPeriod, setAnalyticsPeriod] = useState('7'); // '7' | '30' | '90' | 'custom'
  const [analyticsCustomStart, setAnalyticsCustomStart] = useState('');
  const [analyticsCustomEnd, setAnalyticsCustomEnd] = useState('');
<<<<<<< HEAD

=======
  
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  // Interactive Line Chart States
  const [hoveredPointIndex, setHoveredPointIndex] = useState(null);
  const [showPageviewsSeries, setShowPageviewsSeries] = useState(true);
  const [showUniqueSeries, setShowUniqueSeries] = useState(true);

  // Interactive Bar Chart Hover State
  const [hoveredBarIndex, setHoveredBarIndex] = useState(null);

  // Filters for Audit Log
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedUser, setSelectedUser] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Pagination for Audit Log
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Detail Modal for Audit Log
  const [selectedLog, setSelectedLog] = useState(null);

  // 1. Fetch Audit Logs & Stats
  const fetchLogs = async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    try {
      const res = await api.activityLog();
      const items = res.logs || [];
      setLogs(items);
      if (res.stats) {
        setStats(res.stats);
      } else {
        const todayStr = new Date().toISOString().substring(0, 10);
        const todayCount = items.filter(i => (i.created_at || '').substring(0, 10) === todayStr).length;
        const pubCount = items.filter(i => (i.activity_type || i.action || '').toLowerCase().includes('menyetujui')).length;
        const rejCount = items.filter(i => (i.status === 'Ditolak' || (i.activity_type || i.action || '').toLowerCase().includes('menolak'))).length;
        setStats({
          total: items.length,
          today: todayCount,
          published: pubCount,
          rejected: rejCount
        });
      }
    } catch (e) {
      console.error('Gagal mengambil data activity log:', e);
    } finally {
      setLoading(false);
      if (isManual) setIsRefreshing(false);
    }
  };

  // 2. Fetch Website Analytics
  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const params = { period: analyticsPeriod };
      if (analyticsPeriod === 'custom' && analyticsCustomStart && analyticsCustomEnd) {
        params.start_date = analyticsCustomStart;
        params.end_date = analyticsCustomEnd;
      }
      const data = await api.analytics(params);
      setAnalyticsData(data);
    } catch (err) {
      console.error('Gagal mengambil data analitik website:', err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [analyticsPeriod, analyticsCustomStart, analyticsCustomEnd]);

<<<<<<< HEAD
  // Tutup modal dengan tombol Esc
  useEffect(() => {
    if (!selectedLog) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedLog(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedLog]);

=======
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  // Combined Refresh
  const handleFullRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([fetchLogs(false), fetchAnalytics()]);
    setIsRefreshing(false);
  };

  // Unique list of users for dropdown filter
  const uniqueUsers = useMemo(() => {
    const map = new Map();
    logs.forEach(l => {
      if (l.user_name && !map.has(l.user_name)) {
        map.set(l.user_name, l.user_role || 'Penulis');
      }
    });
    return Array.from(map.entries()).map(([name, role]) => ({ name, role }));
  }, [logs]);

  // Unique activity types for dropdown filter
  const activityTypeOptions = [
    'Penulis membuat artikel',
    'Penulis mengunggah PDF',
    'Penulis mengirim artikel untuk persetujuan',
    'Admin menyetujui artikel',
    'Admin menolak artikel',
    'Admin meminta revisi artikel',
    'Admin mengedit artikel',
    'Admin menghapus artikel',
    'Admin menerbitkan artikel'
  ];

  // Filtering logic for Audit Log
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        (log.user_name && log.user_name.toLowerCase().includes(q)) ||
        (log.article_title && log.article_title.toLowerCase().includes(q)) ||
        (log.details && log.details.toLowerCase().includes(q)) ||
        (log.action && log.action.toLowerCase().includes(q));

      const matchType =
        selectedType === 'ALL' ||
        (log.activity_type && log.activity_type.toLowerCase() === selectedType.toLowerCase()) ||
        (log.action && log.action.toLowerCase().includes(selectedType.toLowerCase()));

      const matchUser = selectedUser === 'ALL' || log.user_name === selectedUser;

      const matchStatus =
        selectedStatus === 'ALL' ||
        (log.status && log.status.toLowerCase() === selectedStatus.toLowerCase());

      let matchDate = true;
      if (log.created_at) {
        const itemDate = log.created_at.substring(0, 10);
        if (startDate && itemDate < startDate) matchDate = false;
        if (endDate && itemDate > endDate) matchDate = false;
      }

      return matchSearch && matchType && matchUser && matchStatus && matchDate;
    });
  }, [logs, search, selectedType, selectedUser, selectedStatus, startDate, endDate]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedType, selectedUser, selectedStatus, startDate, endDate, pageSize]);

  const totalPages = Math.ceil(filteredLogs.length / pageSize) || 1;
  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredLogs.slice(startIndex, startIndex + pageSize);
  }, [filteredLogs, currentPage, pageSize]);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedType('ALL');
    setSelectedUser('ALL');
    setSelectedStatus('ALL');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(
    search || selectedType !== 'ALL' || selectedUser !== 'ALL' || selectedStatus !== 'ALL' || startDate || endDate
  );

<<<<<<< HEAD
  // Penanda warna kecil di samping jenis aktivitas (menggantikan emoji)
  const getActivityTone = (type = '', action = '') => {
    const str = (type + ' ' + action).toLowerCase();
    if (str.includes('pdf')) return 'pdf';
    if (str.includes('menyetujui') || str.includes('menerbitkan')) return 'approve';
    if (str.includes('menolak')) return 'reject';
    if (str.includes('revisi')) return 'revision';
    if (str.includes('hapus')) return 'delete';
    if (str.includes('edit') || str.includes('ubah')) return 'edit';
    if (str.includes('kirim') || str.includes('persetujuan')) return 'submit';
    return 'create';
=======
  const getActivityIcon = (type = '', action = '') => {
    const str = (type + ' ' + action).toLowerCase();
    if (str.includes('pdf')) return { icon: '📄', label: 'PDF', bg: 'icon-pdf' };
    if (str.includes('menyetujui') || str.includes('menerbitkan')) return { icon: '✅', label: 'Setujui', bg: 'icon-approve' };
    if (str.includes('menolak')) return { icon: '❌', label: 'Tolak', bg: 'icon-reject' };
    if (str.includes('revisi')) return { icon: '✏️', label: 'Revisi', bg: 'icon-revision' };
    if (str.includes('hapus')) return { icon: '🗑️', label: 'Hapus', bg: 'icon-delete' };
    if (str.includes('edit') || str.includes('ubah')) return { icon: '📝', label: 'Edit', bg: 'icon-edit' };
    if (str.includes('kirim') || str.includes('persetujuan')) return { icon: '⏳', label: 'Pengajuan', bg: 'icon-submit' };
    return { icon: '➕', label: 'Buat', bg: 'icon-create' };
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  };

  const getStatusBadge = (status = '') => {
    const s = status.toLowerCase();
<<<<<<< HEAD
    if (s.includes('tolak')) return { tone: 'rejected', label: 'Ditolak' };
    if (s.includes('revisi')) return { tone: 'revision', label: 'Perlu revisi' };
    if (s.includes('menunggu') || s.includes('pending')) return { tone: 'pending', label: 'Menunggu persetujuan' };
    return { tone: 'success', label: 'Berhasil' };
  };

  const formatDate = (iso, opts) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('id-ID', opts);
  };
  const formatTime = (iso, opts) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('id-ID', opts);
=======
    if (s.includes('tolak')) return { class: 'status-pill-rejected', label: 'Ditolak', dotColor: '#ef4444' };
    if (s.includes('revisi')) return { class: 'status-pill-revision', label: 'Perlu Revisi', dotColor: '#f59e0b' };
    if (s.includes('menunggu') || s.includes('pending')) return { class: 'status-pill-pending', label: 'Menunggu Persetujuan', dotColor: '#38bdf8' };
    return { class: 'status-pill-success', label: 'Berhasil', dotColor: '#10b981' };
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  };

  // ==========================================
  // SVG Chart Computations for Line & Bar Charts
  // ==========================================
  const trafficData = analyticsData?.traffic_chart || [];
  const loginData = analyticsData?.login_chart || [];
  const popularPages = analyticsData?.popular_pages || [];

  // Line Chart Bounds
  const lineChartWidth = 760;
  const lineChartHeight = 220;
  const paddingX = 40;
  const paddingY = 30;

  const maxTrafficVal = useMemo(() => {
    if (!trafficData.length) return 10;
    let max = 0;
    trafficData.forEach(d => {
      if (d.visits > max) max = d.visits;
      if (d.unique_visitors > max) max = d.unique_visitors;
    });
    return max > 0 ? Math.ceil(max * 1.2) : 10;
  }, [trafficData]);

  const trafficPoints = useMemo(() => {
    if (!trafficData.length) return [];
    const stepX = (lineChartWidth - paddingX * 2) / Math.max(1, trafficData.length - 1);
    return trafficData.map((d, i) => {
      const x = paddingX + i * stepX;
      const yVisits = lineChartHeight - paddingY - (d.visits / maxTrafficVal) * (lineChartHeight - paddingY * 2);
      const yUnique = lineChartHeight - paddingY - (d.unique_visitors / maxTrafficVal) * (lineChartHeight - paddingY * 2);
      return { ...d, x, yVisits, yUnique, index: i };
    });
  }, [trafficData, maxTrafficVal]);

  const visitsPathD = useMemo(() => {
    if (trafficPoints.length === 0) return '';
    return trafficPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.yVisits}`).join(' ');
  }, [trafficPoints]);

<<<<<<< HEAD
=======
  const visitsAreaD = useMemo(() => {
    if (trafficPoints.length === 0) return '';
    const firstX = trafficPoints[0].x;
    const lastX = trafficPoints[trafficPoints.length - 1].x;
    const baseY = lineChartHeight - paddingY;
    return `${visitsPathD} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  }, [trafficPoints, visitsPathD]);

>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  const uniquePathD = useMemo(() => {
    if (trafficPoints.length === 0) return '';
    return trafficPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.yUnique}`).join(' ');
  }, [trafficPoints]);

<<<<<<< HEAD
=======
  const uniqueAreaD = useMemo(() => {
    if (trafficPoints.length === 0) return '';
    const firstX = trafficPoints[0].x;
    const lastX = trafficPoints[trafficPoints.length - 1].x;
    const baseY = lineChartHeight - paddingY;
    return `${uniquePathD} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  }, [trafficPoints, uniquePathD]);

>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  // Bar Chart Bounds for Logins
  const barChartWidth = 760;
  const barChartHeight = 200;
  const barPadX = 35;
  const barPadY = 25;

  const maxLoginVal = useMemo(() => {
    if (!loginData.length) return 5;
    let max = 0;
    loginData.forEach(d => {
      const tot = (d.admin_success || 0) + (d.author_success || 0) + (d.admin_failed || 0) + (d.author_failed || 0);
      if (tot > max) max = tot;
    });
    return max > 0 ? Math.ceil(max * 1.25) : 5;
  }, [loginData]);

  const loginBarGroups = useMemo(() => {
    if (!loginData.length) return [];
    const availableWidth = barChartWidth - barPadX * 2;
    const groupWidth = availableWidth / loginData.length;
    const barWidth = Math.min(18, Math.max(6, groupWidth * 0.22));

    return loginData.map((d, i) => {
      const centerX = barPadX + i * groupWidth + groupWidth / 2;
      const chartH = barChartHeight - barPadY * 2;

<<<<<<< HEAD
=======
      // Grouped bar heights
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
      const hAdmin = ((d.admin_success || 0) / maxLoginVal) * chartH;
      const hAuthor = ((d.author_success || 0) / maxLoginVal) * chartH;
      const hFailed = (((d.admin_failed || 0) + (d.author_failed || 0)) / maxLoginVal) * chartH;

      const baseY = barChartHeight - barPadY;

      return {
        ...d,
        index: i,
        centerX,
<<<<<<< HEAD
        adminBar: { x: centerX - barWidth * 1.5, y: baseY - hAdmin, width: barWidth, height: hAdmin },
        authorBar: { x: centerX - barWidth * 0.5, y: baseY - hAuthor, width: barWidth, height: hAuthor },
        failedBar: { x: centerX + barWidth * 0.5, y: baseY - hFailed, width: barWidth, height: hFailed },
=======
        adminBar: { x: centerX - barWidth * 1.5, y: baseY - hAdmin, width: barWidth, height: hAdmin, val: d.admin_success || 0 },
        authorBar: { x: centerX - barWidth * 0.5, y: baseY - hAuthor, width: barWidth, height: hAuthor, val: d.author_success || 0 },
        failedBar: { x: centerX + barWidth * 0.5, y: baseY - hFailed, width: barWidth, height: hFailed, val: (d.admin_failed || 0) + (d.author_failed || 0) },
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
      };
    });
  }, [loginData, maxLoginVal]);

  const hasTrafficData = trafficData.some(d => d.visits > 0 || d.unique_visitors > 0);
  const hasLoginData = loginData.some(d => (d.admin_success || 0) + (d.author_success || 0) + (d.admin_failed || 0) + (d.author_failed || 0) > 0);

  if (loading) {
    return (
<<<<<<< HEAD
      <div className="activity-log-wrapper">
        <p className="al-loading" role="status">Memuat log aktivitas dan analitik…</p>
=======
      <div className="activity-loading-container">
        <div className="activity-spinner"></div>
        <p>Memuat sistem log riwayat aktivitas & analitik website…</p>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
      </div>
    );
  }

<<<<<<< HEAD
  const hoveredPoint = hoveredPointIndex !== null ? trafficPoints[hoveredPointIndex] : null;
  const hoveredBar = hoveredBarIndex !== null ? loginBarGroups[hoveredBarIndex] : null;

  const periods = [
    { key: '7', label: '7 hari' },
    { key: '30', label: '30 hari' },
    { key: '90', label: '90 hari' },
    { key: 'custom', label: 'Kustom' },
  ];

  return (
    <div className="activity-log-wrapper">
      {/* Header */}
      <header className="al-header">
        <div>
          <h1 className="al-title">Log aktivitas dan analitik</h1>
          <p className="al-subtitle">
            Riwayat tindakan admin dan penulis, serta lalu lintas pengunjung EsportWiki.
          </p>
        </div>
        <button
          type="button"
          className={`al-btn ${isRefreshing ? 'is-busy' : ''}`}
          onClick={handleFullRefresh}
          disabled={isRefreshing}
        >
          <svg className="al-btn-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path
              d="M13.5 8a5.5 5.5 0 1 1-1.7-3.97M13.5 2.5v2.8h-2.8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {isRefreshing ? 'Memperbarui…' : 'Segarkan'}
        </button>
      </header>

      {/* Ringkasan audit trail */}
      <dl className="al-summary">
        <div className="al-summary-item">
          <dt>total tindakan</dt>
          <dd>{fmt(stats.total)}</dd>
        </div>
        <div className="al-summary-item">
          <dt>hari ini</dt>
          <dd>{fmt(stats.today)}</dd>
        </div>
        <div className="al-summary-item">
          <dt>artikel terbit</dt>
          <dd>{fmt(stats.published)}</dd>
        </div>
        <div className="al-summary-item">
          <dt>artikel ditolak</dt>
          <dd>{fmt(stats.rejected)}</dd>
        </div>
      </dl>

      {/* Analitik website */}
      <section className="al-section" aria-labelledby="al-analytics-title">
        <div className="al-section-head">
          <h2 id="al-analytics-title" className="al-h2">Pengunjung website</h2>

          <div className="al-range">
            <div className="al-tabs" role="group" aria-label="Rentang waktu">
              {periods.map(p => (
                <button
                  key={p.key}
                  type="button"
                  className={`al-tab ${analyticsPeriod === p.key ? 'is-active' : ''}`}
                  aria-pressed={analyticsPeriod === p.key}
                  onClick={() => setAnalyticsPeriod(p.key)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {analyticsPeriod === 'custom' && (
              <div className="al-range-custom">
                <input
                  type="date"
                  className="al-input"
                  aria-label="Tanggal mulai"
                  value={analyticsCustomStart}
                  onChange={(e) => setAnalyticsCustomStart(e.target.value)}
                />
                <span className="al-range-sep">sampai</span>
                <input
                  type="date"
                  className="al-input"
                  aria-label="Tanggal selesai"
                  value={analyticsCustomEnd}
                  onChange={(e) => setAnalyticsCustomEnd(e.target.value)}
=======
  return (
    <div className="activity-log-wrapper">
      {/* Page Header */}
      <div className="activity-header">
        <div>
          <div className="activity-breadcrumb">
            <span>ADMIN CMS</span>
            <span className="breadcrumb-separator">/</span>
            <span>AUDIT TRAIL</span>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">LOG AKTIVITAS & ANALITIK</span>
          </div>
          <h1 className="activity-title">
            Log Riwayat Aktivitas & Analitik Website
          </h1>
          <p className="activity-subtitle">
            Pusat pemantauan lalu lintas pengunjung, aktivitas autentikasi, serta audit trail riwayat tindakan administratif pada EsportWiki.
          </p>
        </div>
        <div className="activity-header-actions">
          <button
            className={`btn-activity-refresh ${isRefreshing ? 'is-spinning' : ''}`}
            onClick={handleFullRefresh}
            title="Segarkan data riwayat dan analitik"
          >
            <span className="refresh-icon">🔄</span>
            {isRefreshing ? 'Memperbarui…' : 'Segarkan Data'}
          </button>
        </div>
      </div>

      {/* 1. Dashboard Statistik Audit Trail Utama (4 Kartu) */}
      <div className="activity-stats-grid">
        {/* Card 1: Total Aktivitas */}
        <div className="activity-stat-card card-total">
          <div className="stat-card-top">
            <div className="stat-icon-wrapper icon-total">📜</div>
            <span className="stat-badge badge-total">Sepanjang Waktu</span>
          </div>
          <div className="stat-number">{stats.total}</div>
          <div className="stat-title">Total Tindakan Sistem</div>
          <div className="stat-description">Semua rekam jejak audit sistem</div>
        </div>

        {/* Card 2: Aktivitas Hari Ini */}
        <div className="activity-stat-card card-today">
          <div className="stat-card-top">
            <div className="stat-icon-wrapper icon-today">📅</div>
            <span className="stat-badge badge-today">Hari Ini</span>
          </div>
          <div className="stat-number">{stats.today}</div>
          <div className="stat-title">Aktivitas Hari Ini</div>
          <div className="stat-description">Tindakan tercatat per hari ini</div>
        </div>

        {/* Card 3: Artikel Diterbitkan */}
        <div className="activity-stat-card card-published">
          <div className="stat-card-top">
            <div className="stat-icon-wrapper icon-published">📢</div>
            <span className="stat-badge badge-published">Publikasi Sukses</span>
          </div>
          <div className="stat-number">{stats.published}</div>
          <div className="stat-title">Artikel Diterbitkan</div>
          <div className="stat-description">Disetujui dan tayang di website</div>
        </div>

        {/* Card 4: Artikel Ditolak */}
        <div className="activity-stat-card card-rejected">
          <div className="stat-card-top">
            <div className="stat-icon-wrapper icon-rejected">🚫</div>
            <span className="stat-badge badge-rejected">Moderasi Ditolak</span>
          </div>
          <div className="stat-number">{stats.rejected}</div>
          <div className="stat-title">Artikel Ditolak</div>
          <div className="stat-description">Pengajuan ditolak oleh admin</div>
        </div>
      </div>

      {/* ========================================================
          BAGIAN WEBSITE ANALYTICS / STATISTIK PENGGUNAAN WEBSITE
          (Ditempatkan setelah statistik utama & sebelum tabel riwayat)
      ======================================================== */}
      <section className="analytics-dashboard-section">
        <div className="analytics-section-header">
          <div className="analytics-title-group">
            <div className="analytics-tag-pill">
              <span className="live-dot"></span>
              REAL-TIME WEB ANALYTICS
            </div>
            <h2 className="analytics-main-title">Statistik Penggunaan & Pengunjung Website</h2>
            <p className="analytics-main-sub">
              Pantau tren trafik kunjungan, rasio pengunjung unik, volume login harian, dan halaman paling diminati.
            </p>
          </div>

          {/* Time Range Filter Controls */}
          <div className="analytics-range-toolbar">
            <div className="range-pill-group">
              <button
                className={`range-pill-btn ${analyticsPeriod === '7' ? 'active' : ''}`}
                onClick={() => setAnalyticsPeriod('7')}
              >
                7 Hari Terakhir
              </button>
              <button
                className={`range-pill-btn ${analyticsPeriod === '30' ? 'active' : ''}`}
                onClick={() => setAnalyticsPeriod('30')}
              >
                30 Hari Terakhir
              </button>
              <button
                className={`range-pill-btn ${analyticsPeriod === '90' ? 'active' : ''}`}
                onClick={() => setAnalyticsPeriod('90')}
              >
                90 Hari Terakhir
              </button>
              <button
                className={`range-pill-btn ${analyticsPeriod === 'custom' ? 'active' : ''}`}
                onClick={() => setAnalyticsPeriod('custom')}
              >
                Kustom
              </button>
            </div>

            {analyticsPeriod === 'custom' && (
              <div className="custom-date-inputs">
                <input
                  type="date"
                  className="analytics-date-picker"
                  value={analyticsCustomStart}
                  onChange={(e) => setAnalyticsCustomStart(e.target.value)}
                  placeholder="Mulai"
                />
                <span className="date-dash">s/d</span>
                <input
                  type="date"
                  className="analytics-date-picker"
                  value={analyticsCustomEnd}
                  onChange={(e) => setAnalyticsCustomEnd(e.target.value)}
                  placeholder="Selesai"
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                />
              </div>
            )}
          </div>
        </div>

<<<<<<< HEAD
        <dl className="al-summary al-summary--flat">
          <div className="al-summary-item">
            <dt>total kunjungan</dt>
            <dd>{fmt(analyticsData?.cards?.total_visits)}</dd>
          </div>
          <div className="al-summary-item">
            <dt>pengunjung unik</dt>
            <dd>{fmt(analyticsData?.cards?.unique_visitors)}</dd>
          </div>
          <div className="al-summary-item">
            <dt>kunjungan hari ini</dt>
            <dd>{fmt(analyticsData?.cards?.today_visits)}</dd>
          </div>
          <div className="al-summary-item">
            <dt>login hari ini</dt>
            <dd>{fmt(analyticsData?.cards?.today_logins)}</dd>
          </div>
        </dl>

        {/* Grafik kunjungan */}
        <div className="al-block">
          <div className="al-block-head">
            <h3 className="al-h3">Tren kunjungan</h3>
            <div className="al-legend">
              <button
                type="button"
                className="al-toggle"
                aria-pressed={showPageviewsSeries}
                onClick={() => setShowPageviewsSeries(!showPageviewsSeries)}
              >
                <span className="al-swatch al-swatch--line al-c-accent"></span>
                Kunjungan
              </button>
              <button
                type="button"
                className="al-toggle"
                aria-pressed={showUniqueSeries}
                onClick={() => setShowUniqueSeries(!showUniqueSeries)}
              >
                <span className="al-swatch al-swatch--line al-c-steel"></span>
                Pengunjung unik
=======
        {/* 1. Empat Kartu Statistik Pengunjung Website */}
        <div className="visitor-stats-grid">
          {/* Card: Total Kunjungan */}
          <div className="visitor-metric-card metric-visits">
            <div className="metric-card-top">
              <div className="metric-icon-box box-visits">🌐</div>
              <span className="metric-trend-label">Sepanjang Masa</span>
            </div>
            <div className="metric-number-display">
              {analyticsData?.cards?.total_visits ?? 0}
            </div>
            <div className="metric-label-title">Total Kunjungan Website</div>
            <div className="metric-footer-sub">Akumulasi tayangan seluruh halaman</div>
          </div>

          {/* Card: Pengunjung Unik */}
          <div className="visitor-metric-card metric-unique">
            <div className="metric-card-top">
              <div className="metric-icon-box box-unique">👥</div>
              <span className="metric-trend-label">Anonim & Terenkripsi</span>
            </div>
            <div className="metric-number-display">
              {analyticsData?.cards?.unique_visitors ?? 0}
            </div>
            <div className="metric-label-title">Pengunjung Unik</div>
            <div className="metric-footer-sub">Perangkat unik tanpa duplikasi refresh</div>
          </div>

          {/* Card: Kunjungan Hari Ini */}
          <div className="visitor-metric-card metric-today">
            <div className="metric-card-top">
              <div className="metric-icon-box box-today">📈</div>
              <span className="metric-trend-label">Hari Ini</span>
            </div>
            <div className="metric-number-display">
              {analyticsData?.cards?.today_visits ?? 0}
            </div>
            <div className="metric-label-title">Kunjungan Hari Ini</div>
            <div className="metric-footer-sub">Tayangan halaman per hari ini</div>
          </div>

          {/* Card: Total Login Hari Ini */}
          <div className="visitor-metric-card metric-logins">
            <div className="metric-card-top">
              <div className="metric-icon-box box-logins">🔐</div>
              <span className="metric-trend-label">Autentikasi Sukses</span>
            </div>
            <div className="metric-number-display">
              {analyticsData?.cards?.today_logins ?? 0}
            </div>
            <div className="metric-label-title">Total Login Hari Ini</div>
            <div className="metric-footer-sub">Admin & kontributor yang masuk</div>
          </div>
        </div>

        {/* 2. Grafik Kunjungan Website (Line Chart) */}
        <div className="analytics-chart-panel">
          <div className="chart-panel-header">
            <div>
              <h3 className="chart-panel-title">Grafik Tren Kunjungan Website</h3>
              <p className="chart-panel-desc">
                Perkembangan jumlah kunjungan (pageviews) dan pengunjung unik berdasarkan kurun waktu.
              </p>
            </div>
            <div className="chart-series-toggles">
              <button
                className={`series-toggle-pill series-visits ${showPageviewsSeries ? 'active' : 'inactive'}`}
                onClick={() => setShowPageviewsSeries(!showPageviewsSeries)}
              >
                <span className="legend-color-dot dot-orange"></span>
                Total Kunjungan (Pageviews)
              </button>
              <button
                className={`series-toggle-pill series-unique ${showUniqueSeries ? 'active' : 'inactive'}`}
                onClick={() => setShowUniqueSeries(!showUniqueSeries)}
              >
                <span className="legend-color-dot dot-cyan"></span>
                Pengunjung Unik
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </button>
            </div>
          </div>

          {analyticsLoading ? (
<<<<<<< HEAD
            <p className="al-empty" role="status">Memuat grafik…</p>
          ) : !hasTrafficData ? (
            <p className="al-empty">
              <strong>Belum ada kunjungan tercatat.</strong>
              Data muncul setelah halaman website dibuka.
            </p>
          ) : (
            <div className="al-chart-scroll">
              <div className="al-chart">
                <svg
                  viewBox={`0 0 ${lineChartWidth} ${lineChartHeight}`}
                  className="al-svg"
                  role="img"
                  aria-label="Grafik tren kunjungan dan pengunjung unik"
                >
                  {/* Grid */}
                  {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
                    const y = paddingY + pct * (lineChartHeight - paddingY * 2);
                    const val = Math.round(maxTrafficVal * (1 - pct));
                    return (
                      <g key={idx}>
                        <line className="al-grid" x1={paddingX} y1={y} x2={lineChartWidth - paddingX} y2={y} />
                        <text className="al-axis" x={paddingX - 10} y={y + 4} textAnchor="end">
=======
            <div className="chart-loading-state">
              <div className="activity-spinner"></div>
              <span>Memuat data grafik kunjungan…</span>
            </div>
          ) : !hasTrafficData ? (
            <div className="chart-empty-state">
              <span className="chart-empty-icon">📈</span>
              <h4>Belum Ada Data Kunjungan Tercatat</h4>
              <p>Data kunjungan akan otomatis terisi saat pengunjung dan admin membuka halaman website.</p>
            </div>
          ) : (
            <div className="svg-chart-container">
              <svg
                viewBox={`0 0 ${lineChartWidth} ${lineChartHeight}`}
                className="analytics-line-svg"
                preserveAspectRatio="none"
              >
                <defs>
                  {/* Orange gradient for visits area */}
                  <linearGradient id="orangeAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff6600" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#ff6600" stopOpacity="0.0" />
                  </linearGradient>
                  {/* Cyan gradient for unique visitors area */}
                  <linearGradient id="cyanAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Grid Lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
                  const y = paddingY + pct * (lineChartHeight - paddingY * 2);
                  const val = Math.round(maxTrafficVal * (1 - pct));
                  return (
                    <g key={idx}>
                      <line
                        x1={paddingX}
                        y1={y}
                        x2={lineChartWidth - paddingX}
                        y2={y}
                        stroke="#232a3d"
                        strokeDasharray="4 4"
                      />
                      <text x={paddingX - 10} y={y + 4} fill="#64748b" fontSize="10" textAnchor="end">
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* X Axis Labels */}
                {trafficPoints.map((p, idx) => {
                  // Show spaced out labels to prevent overlap
                  const showEvery = trafficPoints.length > 14 ? Math.ceil(trafficPoints.length / 7) : 1;
                  if (idx % showEvery !== 0 && idx !== trafficPoints.length - 1) return null;
                  return (
                    <text
                      key={idx}
                      x={p.x}
                      y={lineChartHeight - 8}
                      fill="#64748b"
                      fontSize="10"
                      textAnchor="middle"
                    >
                      {p.label}
                    </text>
                  );
                })}

                {/* Area Fills */}
                {showPageviewsSeries && visitsAreaD && (
                  <path d={visitsAreaD} fill="url(#orangeAreaGrad)" />
                )}
                {showUniqueSeries && uniqueAreaD && (
                  <path d={uniqueAreaD} fill="url(#cyanAreaGrad)" />
                )}

                {/* Paths */}
                {showPageviewsSeries && visitsPathD && (
                  <path
                    d={visitsPathD}
                    fill="none"
                    stroke="#ff6600"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {showUniqueSeries && uniquePathD && (
                  <path
                    d={uniquePathD}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Hover vertical indicator */}
                {hoveredPointIndex !== null && trafficPoints[hoveredPointIndex] && (
                  <line
                    x1={trafficPoints[hoveredPointIndex].x}
                    y1={paddingY}
                    x2={trafficPoints[hoveredPointIndex].x}
                    y2={lineChartHeight - paddingY}
                    stroke="#f8fafc"
                    strokeDasharray="3 3"
                    strokeWidth="1.2"
                  />
                )}

                {/* Interactive Points */}
                {trafficPoints.map((p, idx) => {
                  const isHovered = hoveredPointIndex === idx;
                  return (
                    <g key={idx}>
                      {/* Invisible hover target */}
                      <rect
                        x={p.x - 12}
                        y={paddingY}
                        width="24"
                        height={lineChartHeight - paddingY * 2}
                        fill="transparent"
                        cursor="pointer"
                        onMouseEnter={() => setHoveredPointIndex(idx)}
                        onMouseLeave={() => setHoveredPointIndex(null)}
                      />
                      {showPageviewsSeries && (
                        <circle
                          cx={p.x}
                          cy={p.yVisits}
                          r={isHovered ? 6 : 3.5}
                          fill="#ff6600"
                          stroke="#181c28"
                          strokeWidth="2"
                          pointerEvents="none"
                        />
                      )}
                      {showUniqueSeries && (
                        <circle
                          cx={p.x}
                          cy={p.yUnique}
                          r={isHovered ? 6 : 3.5}
                          fill="#38bdf8"
                          stroke="#181c28"
                          strokeWidth="2"
                          pointerEvents="none"
                        />
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Tooltip Overlay */}
              {hoveredPointIndex !== null && trafficPoints[hoveredPointIndex] && (
                <div
                  className="chart-interactive-tooltip"
                  style={{
                    left: `${(trafficPoints[hoveredPointIndex].x / lineChartWidth) * 100}%`,
                    top: `${(trafficPoints[hoveredPointIndex].yVisits / lineChartHeight) * 100}%`
                  }}
                >
                  <div className="tooltip-date-header">
                    📅 {trafficPoints[hoveredPointIndex].date} ({trafficPoints[hoveredPointIndex].label})
                  </div>
                  <div className="tooltip-stat-row stat-row-orange">
                    <span className="tooltip-dot dot-orange"></span>
                    <span>Total Kunjungan:</span>
                    <strong>{trafficPoints[hoveredPointIndex].visits} views</strong>
                  </div>
                  <div className="tooltip-stat-row stat-row-cyan">
                    <span className="tooltip-dot dot-cyan"></span>
                    <span>Pengunjung Unik:</span>
                    <strong>{trafficPoints[hoveredPointIndex].unique_visitors} users</strong>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3 & 4. Grid Dua Kolom: Grafik Login & Halaman Terpopuler */}
        <div className="analytics-dual-grid">
          {/* 3. Grafik Aktivitas Login (Bar Chart) */}
          <div className="analytics-card-half">
            <div className="half-card-header">
              <div>
                <h4 className="half-card-title">Aktivitas Login Berdasarkan Waktu</h4>
                <p className="half-card-sub">Distribusi login sukses (Admin vs Penulis) dan percobaan gagal.</p>
              </div>
              <div className="login-legend-cluster">
                <span className="legend-chip chip-admin">
                  <span className="chip-dot dot-orange"></span> Admin
                </span>
                <span className="legend-chip chip-author">
                  <span className="chip-dot dot-cyan"></span> Penulis
                </span>
                <span className="legend-chip chip-failed">
                  <span className="chip-dot dot-red"></span> Gagal
                </span>
              </div>
            </div>

            {analyticsLoading ? (
              <div className="chart-loading-state-sm">
                <div className="activity-spinner"></div>
              </div>
            ) : !hasLoginData ? (
              <div className="chart-empty-state-sm">
                <span className="chart-empty-icon-sm">🔐</span>
                <h5>Belum Ada Riwayat Login</h5>
                <p>Data login berhasil dan gagal akan muncul saat ada pengguna yang masuk ke portal.</p>
              </div>
            ) : (
              <div className="svg-barchart-container">
                <svg
                  viewBox={`0 0 ${barChartWidth} ${barChartHeight}`}
                  className="analytics-bar-svg"
                  preserveAspectRatio="none"
                >
                  {/* Grid Lines */}
                  {[0, 0.5, 1].map((pct, idx) => {
                    const y = barPadY + pct * (barChartHeight - barPadY * 2);
                    const val = Math.round(maxLoginVal * (1 - pct));
                    return (
                      <g key={idx}>
                        <line
                          x1={barPadX}
                          y1={y}
                          x2={barChartWidth - barPadX}
                          y2={y}
                          stroke="#232a3d"
                          strokeDasharray="4 4"
                        />
                        <text x={barPadX - 8} y={y + 4} fill="#64748b" fontSize="9" textAnchor="end">
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                          {val}
                        </text>
                      </g>
                    );
                  })}

<<<<<<< HEAD
                  {/* Label sumbu X */}
                  {trafficPoints.map((p, idx) => {
                    const showEvery = trafficPoints.length > 14 ? Math.ceil(trafficPoints.length / 7) : 1;
                    if (idx % showEvery !== 0 && idx !== trafficPoints.length - 1) return null;
                    return (
                      <text key={idx} className="al-axis" x={p.x} y={lineChartHeight - 8} textAnchor="middle">
                        {p.label}
                      </text>
                    );
                  })}

                  {/* Garis hover */}
                  {hoveredPoint && (
                    <line
                      className="al-cursor"
                      x1={hoveredPoint.x}
                      y1={paddingY}
                      x2={hoveredPoint.x}
                      y2={lineChartHeight - paddingY}
                    />
                  )}

                  {/* Garis data */}
                  {showUniqueSeries && uniquePathD && <path className="al-line al-line--steel" d={uniquePathD} />}
                  {showPageviewsSeries && visitsPathD && <path className="al-line al-line--accent" d={visitsPathD} />}

                  {/* Titik hanya muncul saat hover */}
                  {hoveredPoint && showUniqueSeries && (
                    <circle className="al-dot al-dot--steel" cx={hoveredPoint.x} cy={hoveredPoint.yUnique} r="4" />
                  )}
                  {hoveredPoint && showPageviewsSeries && (
                    <circle className="al-dot al-dot--accent" cx={hoveredPoint.x} cy={hoveredPoint.yVisits} r="4" />
                  )}

                  {/* Area sentuh */}
                  {trafficPoints.map((p, idx) => (
                    <rect
                      key={idx}
                      x={p.x - 12}
                      y={paddingY}
                      width="24"
                      height={lineChartHeight - paddingY * 2}
                      fill="transparent"
                      onMouseEnter={() => setHoveredPointIndex(idx)}
                      onMouseLeave={() => setHoveredPointIndex(null)}
                    />
                  ))}
                </svg>

                {hoveredPoint && (
                  <div
                    className="al-tooltip"
                    style={{
                      left: `${(hoveredPoint.x / lineChartWidth) * 100}%`,
                      top: `${(Math.min(
                        showPageviewsSeries ? hoveredPoint.yVisits : Infinity,
                        showUniqueSeries ? hoveredPoint.yUnique : Infinity
                      ) / lineChartHeight) * 100}%`,
                      transform: tipTransform((hoveredPoint.x / lineChartWidth) * 100)
                    }}
                  >
                    <div className="al-tooltip-title">{hoveredPoint.date}</div>
                    <div className="al-tooltip-row">
                      <span className="al-swatch al-c-accent"></span>
                      <span>Kunjungan</span>
                      <strong>{fmt(hoveredPoint.visits)}</strong>
                    </div>
                    <div className="al-tooltip-row">
                      <span className="al-swatch al-c-steel"></span>
                      <span>Pengunjung unik</span>
                      <strong>{fmt(hoveredPoint.unique_visitors)}</strong>
=======
                  {/* Render Grouped Bars */}
                  {loginBarGroups.map((g, idx) => {
                    const isHovered = hoveredBarIndex === idx;
                    const showLabel = loginBarGroups.length > 14 ? idx % Math.ceil(loginBarGroups.length / 7) === 0 : true;

                    return (
                      <g
                        key={idx}
                        onMouseEnter={() => setHoveredBarIndex(idx)}
                        onMouseLeave={() => setHoveredBarIndex(null)}
                        cursor="pointer"
                      >
                        {/* Invisible full column hover target */}
                        <rect
                          x={g.centerX - 20}
                          y={barPadY}
                          width="40"
                          height={barChartHeight - barPadY * 2}
                          fill={isHovered ? 'rgba(255, 255, 255, 0.04)' : 'transparent'}
                        />

                        {/* Admin Bar */}
                        {g.adminBar.height > 0 && (
                          <rect
                            x={g.adminBar.x}
                            y={g.adminBar.y}
                            width={g.adminBar.width}
                            height={g.adminBar.height}
                            fill="#ff6600"
                            rx="2"
                          />
                        )}

                        {/* Author Bar */}
                        {g.authorBar.height > 0 && (
                          <rect
                            x={g.authorBar.x}
                            y={g.authorBar.y}
                            width={g.authorBar.width}
                            height={g.authorBar.height}
                            fill="#38bdf8"
                            rx="2"
                          />
                        )}

                        {/* Failed Bar */}
                        {g.failedBar.height > 0 && (
                          <rect
                            x={g.failedBar.x}
                            y={g.failedBar.y}
                            width={g.failedBar.width}
                            height={g.failedBar.height}
                            fill="#ef4444"
                            rx="2"
                          />
                        )}

                        {/* Label */}
                        {showLabel && (
                          <text
                            x={g.centerX}
                            y={barChartHeight - 6}
                            fill="#64748b"
                            fontSize="9"
                            textAnchor="middle"
                          >
                            {g.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Bar Tooltip */}
                {hoveredBarIndex !== null && loginBarGroups[hoveredBarIndex] && (
                  <div
                    className="barchart-interactive-tooltip"
                    style={{
                      left: `${(loginBarGroups[hoveredBarIndex].centerX / barChartWidth) * 100}%`
                    }}
                  >
                    <div className="tooltip-date-header">
                      📅 {loginBarGroups[hoveredBarIndex].date}
                    </div>
                    <div className="tooltip-stat-row stat-row-orange">
                      <span>Login Admin:</span>
                      <strong>{loginBarGroups[hoveredBarIndex].admin_success} sukses</strong>
                    </div>
                    <div className="tooltip-stat-row stat-row-cyan">
                      <span>Login Penulis:</span>
                      <strong>{loginBarGroups[hoveredBarIndex].author_success} sukses</strong>
                    </div>
                    <div className="tooltip-stat-row stat-row-red">
                      <span>Login Gagal:</span>
                      <strong>
                        {(loginBarGroups[hoveredBarIndex].admin_failed || 0) + (loginBarGroups[hoveredBarIndex].author_failed || 0)} kali
                      </strong>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                    </div>
                  </div>
                )}
              </div>
<<<<<<< HEAD
            </div>
          )}
        </div>

        {/* Login dan halaman populer */}
        <div className="al-dual">
          <div className="al-block">
            <div className="al-block-head">
              <h3 className="al-h3">Aktivitas login</h3>
              <div className="al-legend">
                <span className="al-legend-item"><span className="al-swatch al-c-accent"></span>Admin</span>
                <span className="al-legend-item"><span className="al-swatch al-c-steel"></span>Penulis</span>
                <span className="al-legend-item"><span className="al-swatch al-c-bad"></span>Gagal</span>
              </div>
            </div>

            {analyticsLoading ? (
              <p className="al-empty" role="status">Memuat grafik…</p>
            ) : !hasLoginData ? (
              <p className="al-empty">
                <strong>Belum ada riwayat login.</strong>
                Login berhasil dan gagal akan tampil di sini.
              </p>
            ) : (
              <div className="al-chart-scroll">
                <div className="al-chart">
                  <svg
                    viewBox={`0 0 ${barChartWidth} ${barChartHeight}`}
                    className="al-svg"
                    role="img"
                    aria-label="Grafik login sukses dan gagal per hari"
                  >
                    {[0, 0.5, 1].map((pct, idx) => {
                      const y = barPadY + pct * (barChartHeight - barPadY * 2);
                      const val = Math.round(maxLoginVal * (1 - pct));
                      return (
                        <g key={idx}>
                          <line className="al-grid" x1={barPadX} y1={y} x2={barChartWidth - barPadX} y2={y} />
                          <text className="al-axis" x={barPadX - 8} y={y + 4} textAnchor="end">
                            {val}
                          </text>
                        </g>
                      );
                    })}

                    {loginBarGroups.map((g, idx) => {
                      const isHovered = hoveredBarIndex === idx;
                      const showLabel = loginBarGroups.length > 14 ? idx % Math.ceil(loginBarGroups.length / 7) === 0 : true;

                      return (
                        <g
                          key={idx}
                          onMouseEnter={() => setHoveredBarIndex(idx)}
                          onMouseLeave={() => setHoveredBarIndex(null)}
                        >
                          <rect
                            className={isHovered ? 'al-bar-hit is-hovered' : 'al-bar-hit'}
                            x={g.centerX - 20}
                            y={barPadY}
                            width="40"
                            height={barChartHeight - barPadY * 2}
                          />
                          {g.adminBar.height > 0 && (
                            <rect className="al-bar al-bar--accent" x={g.adminBar.x} y={g.adminBar.y} width={g.adminBar.width} height={g.adminBar.height} />
                          )}
                          {g.authorBar.height > 0 && (
                            <rect className="al-bar al-bar--steel" x={g.authorBar.x} y={g.authorBar.y} width={g.authorBar.width} height={g.authorBar.height} />
                          )}
                          {g.failedBar.height > 0 && (
                            <rect className="al-bar al-bar--bad" x={g.failedBar.x} y={g.failedBar.y} width={g.failedBar.width} height={g.failedBar.height} />
                          )}
                          {showLabel && (
                            <text className="al-axis" x={g.centerX} y={barChartHeight - 6} textAnchor="middle">
                              {g.label}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  {hoveredBar && (
                    <div
                      className="al-tooltip"
                      style={{
                        left: `${(hoveredBar.centerX / barChartWidth) * 100}%`,
                        top: 0,
                        transform: tipTransform((hoveredBar.centerX / barChartWidth) * 100)
                      }}
                    >
                      <div className="al-tooltip-title">{hoveredBar.date}</div>
                      <div className="al-tooltip-row">
                        <span className="al-swatch al-c-accent"></span>
                        <span>Admin</span>
                        <strong>{fmt(hoveredBar.admin_success)}</strong>
                      </div>
                      <div className="al-tooltip-row">
                        <span className="al-swatch al-c-steel"></span>
                        <span>Penulis</span>
                        <strong>{fmt(hoveredBar.author_success)}</strong>
                      </div>
                      <div className="al-tooltip-row">
                        <span className="al-swatch al-c-bad"></span>
                        <span>Gagal</span>
                        <strong>{fmt((hoveredBar.admin_failed || 0) + (hoveredBar.author_failed || 0))}</strong>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="al-block">
            <div className="al-block-head">
              <h3 className="al-h3">Halaman terpopuler</h3>
            </div>

            {analyticsLoading ? (
              <p className="al-empty" role="status">Memuat data halaman…</p>
            ) : popularPages.length === 0 ? (
              <p className="al-empty">
                <strong>Belum ada kunjungan halaman.</strong>
                Kunjungan ke beranda, turnamen, dan artikel akan dicatat otomatis.
              </p>
            ) : (
              <ol className="al-pages">
                {popularPages.map((page, idx) => (
                  <li key={idx} className="al-page">
                    <span className="al-page-rank">{idx + 1}</span>
                    <div className="al-page-main">
                      <span className="al-page-name">{page.page_title}</span>
                      <span className="al-page-slug">{page.page_url}</span>
                      <div className="al-page-track">
                        <div
                          className="al-page-fill"
                          style={{ width: `${Math.max(4, Math.min(100, page.percentage))}%` }}
                        ></div>
                      </div>
                    </div>
                    <div className="al-page-nums">
                      <span className="al-page-views">{fmt(page.visits)} views</span>
                      <span className="al-page-unique">{fmt(page.unique_visitors)} unik, {page.percentage}%</span>
                    </div>
                  </li>
                ))}
              </ol>
=======
            )}
          </div>

          {/* 4. Grafik Halaman Terpopuler (Popular Pages) */}
          <div className="analytics-card-half">
            <div className="half-card-header">
              <div>
                <h4 className="half-card-title">Halaman Terpopuler</h4>
                <p className="half-card-sub">Halaman yang paling sering dikunjungi oleh pengguna dan pengunjung.</p>
              </div>
              <span className="popular-badge">Top {popularPages.length} Pages</span>
            </div>

            {analyticsLoading ? (
              <div className="chart-loading-state-sm">
                <div className="activity-spinner"></div>
              </div>
            ) : popularPages.length === 0 ? (
              <div className="chart-empty-state-sm">
                <span className="chart-empty-icon-sm">📄</span>
                <h5>Belum Ada Data Kunjungan Halaman</h5>
                <p>Kunjungan pada beranda, turnamen, dan artikel akan tercatat otomatis di sini.</p>
              </div>
            ) : (
              <div className="popular-pages-list">
                {popularPages.map((page, idx) => (
                  <div key={idx} className="popular-page-item">
                    <div className="page-item-header">
                      <div className="page-rank-title">
                        <span className={`page-rank-num ${idx === 0 ? 'rank-first' : ''}`}>#{idx + 1}</span>
                        <div className="page-meta-stack">
                          <span className="page-human-name">{page.page_title}</span>
                          <span className="page-url-slug">{page.page_url}</span>
                        </div>
                      </div>
                      <div className="page-numbers-stack">
                        <span className="page-views-bold">{page.visits} views</span>
                        <span className="page-unique-sub">{page.unique_visitors} unik ({page.percentage}%)</span>
                      </div>
                    </div>
                    {/* Progress Bar */}
                    <div className="popular-progress-track">
                      <div
                        className="popular-progress-fill"
                        style={{ width: `${Math.max(4, Math.min(100, page.percentage))}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
            )}
          </div>
        </div>
      </section>

<<<<<<< HEAD
      {/* Riwayat tindakan */}
      <section className="al-section" aria-labelledby="al-audit-title">
        <div className="al-section-head">
          <h2 id="al-audit-title" className="al-h2">Riwayat tindakan</h2>
          {hasActiveFilters && (
            <button type="button" className="al-link" onClick={handleResetFilters}>
              Hapus semua filter
=======
      {/* ========================================================
          BAGIAN RIWAYAT AKTIVITAS (AUDIT TRAIL)
      ======================================================== */}
      {/* 2. Fitur Pencarian dan Filter Toolbar */}
      <div className="activity-toolbar-panel">
        <div className="toolbar-top-row">
          {/* Search Input */}
          <div className="activity-search-field">
            <span className="search-symbol">🔍</span>
            <input
              type="text"
              className="activity-search-input"
              placeholder="Cari nama pengguna, judul artikel, atau keterangan…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="btn-clear-search" onClick={() => setSearch('')}>×</button>
            )}
          </div>

          {/* Reset Button */}
          {hasActiveFilters && (
            <button className="btn-activity-reset" onClick={handleResetFilters}>
              ✕ Reset Semua Filter
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
            </button>
          )}
        </div>

<<<<<<< HEAD
        <div className="al-filters">
          <div className="al-field al-field--search">
            <label htmlFor="al-search">Cari</label>
            <div className="al-search">
              <input
                id="al-search"
                type="text"
                className="al-input"
                placeholder="Nama pengguna, judul artikel, atau keterangan"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button type="button" className="al-search-clear" aria-label="Kosongkan pencarian" onClick={() => setSearch('')}>
                  ×
                </button>
              )}
            </div>
          </div>

          <div className="al-field">
            <label htmlFor="al-type">Jenis aktivitas</label>
            <select id="al-type" className="al-input" value={selectedType} onChange={(e) => setSelectedType(e.target.value)}>
              <option value="ALL">Semua</option>
=======
        {/* Filter Dropdowns Grid */}
        <div className="toolbar-filters-grid">
          {/* Filter Jenis Aktivitas */}
          <div className="filter-item">
            <label className="filter-item-label">Jenis Aktivitas:</label>
            <select
              className="activity-filter-select"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="ALL">Semua Jenis Aktivitas</option>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              {activityTypeOptions.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

<<<<<<< HEAD
          <div className="al-field">
            <label htmlFor="al-user">Pengguna</label>
            <select id="al-user" className="al-input" value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)}>
              <option value="ALL">Semua</option>
=======
          {/* Filter Pengguna */}
          <div className="filter-item">
            <label className="filter-item-label">Pengguna:</label>
            <select
              className="activity-filter-select"
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
            >
              <option value="ALL">Semua Pengguna</option>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              {uniqueUsers.map(u => (
                <option key={u.name} value={u.name}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

<<<<<<< HEAD
          <div className="al-field">
            <label htmlFor="al-status">Status</label>
            <select id="al-status" className="al-input" value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
              <option value="ALL">Semua</option>
              <option value="Berhasil">Berhasil</option>
              <option value="Menunggu Persetujuan">Menunggu persetujuan</option>
              <option value="Perlu Revisi">Perlu revisi</option>
=======
          {/* Filter Status */}
          <div className="filter-item">
            <label className="filter-item-label">Status Tindakan:</label>
            <select
              className="activity-filter-select"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="ALL">Semua Status</option>
              <option value="Berhasil">Berhasil</option>
              <option value="Menunggu Persetujuan">Menunggu Persetujuan</option>
              <option value="Perlu Revisi">Perlu Revisi</option>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              <option value="Ditolak">Ditolak</option>
            </select>
          </div>

<<<<<<< HEAD
          <div className="al-field">
            <label htmlFor="al-from">Dari tanggal</label>
            <input id="al-from" type="date" className="al-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>

          <div className="al-field">
            <label htmlFor="al-to">Sampai tanggal</label>
            <input id="al-to" type="date" className="al-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>

        <div className="al-results">
          <span>
            {fmt(filteredLogs.length)} dari {fmt(logs.length)} catatan
          </span>
          <label className="al-pagesize">
            Per halaman
            <select className="al-input" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>

        <div className="al-table-scroll">
          <table className="al-table">
            <thead>
              <tr>
                <th className="al-col-no">No.</th>
                <th>Waktu</th>
                <th>Pengguna</th>
                <th>Aktivitas</th>
                <th>Artikel</th>
                <th>Keterangan</th>
                <th>Status</th>
                <th><span className="al-sr-only">Aksi</span></th>
=======
          {/* Filter Rentang Tanggal Mulai */}
          <div className="filter-item">
            <label className="filter-item-label">Mulai Tanggal:</label>
            <input
              type="date"
              className="activity-date-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          {/* Filter Rentang Tanggal Akhir */}
          <div className="filter-item">
            <label className="filter-item-label">Sampai Tanggal:</label>
            <input
              type="date"
              className="activity-date-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Results summary bar */}
      <div className="activity-results-bar">
        <span>
          Menampilkan <strong>{filteredLogs.length}</strong> riwayat dari total <strong>{logs.length}</strong> catatan aktivitas
        </span>
        <div className="page-size-selector">
          <label>Tampilkan per halaman:</label>
          <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* 3. Tabel Riwayat Aktivitas */}
      <div className="activity-table-card">
        <div className="activity-table-scroll">
          <table className="esports-activity-table">
            <thead>
              <tr>
                <th className="th-no">No.</th>
                <th className="th-datetime">Tanggal & Waktu</th>
                <th className="th-user">Nama Pengguna</th>
                <th className="th-type">Jenis Aktivitas</th>
                <th className="th-article">Artikel Terkait</th>
                <th className="th-details">Keterangan Tindakan</th>
                <th className="th-status">Status</th>
                <th className="th-action text-right">Aksi</th>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </tr>
            </thead>
            <tbody>
              {paginatedLogs.map((log, index) => {
                const itemNo = (currentPage - 1) * pageSize + index + 1;
<<<<<<< HEAD
                const tone = getActivityTone(log.activity_type, log.action);
                const statusInfo = getStatusBadge(log.status);
                const hasArticle = log.article_title && log.article_title !== '-';

                return (
                  <tr key={log.id}>
                    <td className="al-col-no">{itemNo}</td>
                    <td className="al-col-time">
                      {formatDate(log.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}
                      <span className="al-sub">
                        {formatTime(log.created_at, { hour: '2-digit', minute: '2-digit' })} WIB
                      </span>
                    </td>
                    <td className="al-col-user">
                      {log.user_name || 'Pengguna'}
                      <span className="al-sub">{log.user_role || 'Penulis'}</span>
                    </td>
                    <td className="al-col-type">
                      <span className={`al-mark al-mark--${tone}`} aria-hidden="true"></span>
                      {log.activity_type || log.action}
                    </td>
                    <td className="al-col-article">
                      {hasArticle ? (
                        <span className="al-clip" title={log.article_title}>{log.article_title}</span>
                      ) : (
                        <span className="al-sub">-</span>
                      )}
                    </td>
                    <td className="al-col-details">
                      <span className="al-clip al-clip--2" title={log.details || log.action}>
                        {log.details || log.action}
                      </span>
                    </td>
                    <td className="al-col-status">
                      <span className={`al-status al-status--${statusInfo.tone}`}>
                        <span className="al-mark" aria-hidden="true"></span>
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="al-col-action">
                      <button type="button" className="al-link" onClick={() => setSelectedLog(log)}>
                        Rincian
=======
                const dateObj = new Date(log.created_at);
                const formattedDate = dateObj.toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                });
                const formattedTime = dateObj.toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit'
                });

                const actInfo = getActivityIcon(log.activity_type, log.action);
                const statusInfo = getStatusBadge(log.status);

                return (
                  <tr key={log.id} className="activity-row-item">
                    <td className="cell-no">{itemNo}</td>
                    <td className="cell-datetime">
                      <div className="datetime-stack">
                        <span className="date-text">{formattedDate}</span>
                        <span className="time-text">{formattedTime} WIB</span>
                      </div>
                    </td>
                    <td className="cell-user">
                      <div className="user-profile-badge">
                        <div className="user-avatar-circle">
                          {(log.user_name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div className="user-details-stack">
                          <span className="user-display-name">{log.user_name || 'Pengguna'}</span>
                          <span className={`user-role-tag ${log.user_role === 'Admin' ? 'role-admin' : 'role-author'}`}>
                            {log.user_role || 'Penulis'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="cell-type">
                      <div className="activity-type-pill">
                        <span className={`activity-type-icon ${actInfo.bg}`}>{actInfo.icon}</span>
                        <span className="activity-type-name">{log.activity_type || log.action}</span>
                      </div>
                    </td>
                    <td className="cell-article">
                      {log.article_title && log.article_title !== '-' ? (
                        <div className="article-title-highlight" title={log.article_title}>
                          📰 {log.article_title}
                        </div>
                      ) : (
                        <span className="article-title-empty">-</span>
                      )}
                    </td>
                    <td className="cell-details">
                      <div className="details-text-snippet" title={log.details || log.action}>
                        {log.details || log.action}
                      </div>
                    </td>
                    <td className="cell-status">
                      <span className={`status-badge-chip ${statusInfo.class}`}>
                        <span className="status-indicator-dot" style={{ backgroundColor: statusInfo.dotColor }}></span>
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="cell-action text-right">
                      <button
                        className="btn-view-detail"
                        onClick={() => setSelectedLog(log)}
                        title="Lihat Rincian Aktivitas"
                      >
                        👁️ Detail
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                      </button>
                    </td>
                  </tr>
                );
              })}

<<<<<<< HEAD
              {paginatedLogs.length === 0 && (
                <tr>
                  <td colSpan={8} className="al-table-empty">
                    <strong>Tidak ada catatan.</strong>
                    {hasActiveFilters
                      ? 'Tidak ada catatan yang cocok dengan filter ini.'
                      : 'Belum ada aktivitas yang tersimpan.'}
                    {hasActiveFilters && (
                      <button type="button" className="al-link" onClick={handleResetFilters}>
                        Hapus filter
                      </button>
                    )}
=======
              {/* Empty State */}
              {paginatedLogs.length === 0 && (
                <tr>
                  <td colSpan={8} className="activity-empty-cell">
                    <div className="activity-empty-box">
                      <span className="empty-state-icon">📜</span>
                      <h3>Tidak Ada Catatan Aktivitas Ditemukan</h3>
                      <p>
                        {hasActiveFilters
                          ? 'Tidak ada riwayat aktivitas yang cocok dengan kriteria pencarian dan filter yang Anda pilih.'
                          : 'Belum ada catatan aktivitas yang tersimpan di dalam sistem.'}
                      </p>
                      {hasActiveFilters && (
                        <button className="btn-activity-reset-empty" onClick={handleResetFilters}>
                          Reset Filter
                        </button>
                      )}
                    </div>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

<<<<<<< HEAD
        {filteredLogs.length > 0 && (
          <nav className="al-pagination" aria-label="Halaman riwayat">
            <span className="al-pagination-info">
              Halaman {currentPage} dari {totalPages}
            </span>
            <div className="al-pagination-controls">
              <button
                type="button"
                className="al-page-btn"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              >
                Sebelumnya
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                .map((pageNum, idx, arr) => {
                  const prev = arr[idx - 1];
                  return (
                    <React.Fragment key={pageNum}>
                      {prev && pageNum - prev > 1 && <span className="al-ellipsis">…</span>}
                      <button
                        type="button"
                        className={`al-page-btn al-page-btn--num ${currentPage === pageNum ? 'is-active' : ''}`}
                        aria-current={currentPage === pageNum ? 'page' : undefined}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    </React.Fragment>
                  );
                })}

              <button
                type="button"
                className="al-page-btn"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              >
                Selanjutnya
              </button>
            </div>
          </nav>
        )}
      </section>

      {/* Modal rincian */}
      {selectedLog && (
        <div className="al-overlay" onClick={() => setSelectedLog(null)}>
          <div
            className="al-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="al-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="al-dialog-head">
              <div>
                <h3 id="al-dialog-title" className="al-dialog-title">
                  {selectedLog.activity_type || 'Rincian aktivitas'}
                </h3>
                <span className="al-sub">Catatan #{selectedLog.id}</span>
              </div>
              <button type="button" className="al-dialog-close" aria-label="Tutup" onClick={() => setSelectedLog(null)}>
                ×
              </button>
            </div>

            <dl className="al-detail">
              <div>
                <dt>Pengguna</dt>
                <dd>
                  {selectedLog.user_name}
                  {selectedLog.user_role && <span className="al-sub"> ({selectedLog.user_role})</span>}
                  {selectedLog.user_email && <span className="al-sub al-sub--block">{selectedLog.user_email}</span>}
                </dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <span className={`al-status al-status--${getStatusBadge(selectedLog.status).tone}`}>
                    <span className="al-mark" aria-hidden="true"></span>
                    {getStatusBadge(selectedLog.status).label}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Waktu</dt>
                <dd>
                  {formatDate(selectedLog.created_at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })},{' '}
                  {formatTime(selectedLog.created_at, { hour: '2-digit', minute: '2-digit', second: '2-digit' })} WIB
                </dd>
              </div>
              <div>
                <dt>Artikel</dt>
                <dd>
                  {selectedLog.article_title && selectedLog.article_title !== '-'
                    ? selectedLog.article_title
                    : <span className="al-sub">Tidak terkait artikel tertentu</span>}
                </dd>
              </div>
              <div>
                <dt>Keterangan</dt>
                <dd className="al-detail-note">{selectedLog.details || selectedLog.action}</dd>
              </div>
            </dl>

            <div className="al-dialog-foot">
              <span className="al-sub">
                Catatan ini tersimpan permanen, meski artikel terkait diubah atau dihapus.
              </span>
              <button type="button" className="al-btn" onClick={() => setSelectedLog(null)}>
=======
        {/* 4. Pagination Footer */}
        {filteredLogs.length > 0 && (
          <div className="activity-pagination-bar">
            <div className="pagination-info">
              Halaman <strong>{currentPage}</strong> dari <strong>{totalPages}</strong> ({filteredLogs.length} data)
            </div>
            <div className="pagination-controls">
              <button
                className="btn-page-nav"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(1)}
                title="Halaman Pertama"
              >
                ⇤ Pertama
              </button>
              <button
                className="btn-page-nav"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                title="Halaman Sebelumnya"
              >
                ← Sebelumnya
              </button>

              <div className="pagination-page-numbers">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                  .map((pageNum, idx, arr) => {
                    const prev = arr[idx - 1];
                    return (
                      <React.Fragment key={pageNum}>
                        {prev && pageNum - prev > 1 && <span className="pagination-ellipsis">…</span>}
                        <button
                          className={`btn-page-number ${currentPage === pageNum ? 'active' : ''}`}
                          onClick={() => setCurrentPage(pageNum)}
                        >
                          {pageNum}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              <button
                className="btn-page-nav"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                title="Halaman Selanjutnya"
              >
                Selanjutnya →
              </button>
              <button
                className="btn-page-nav"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(totalPages)}
                title="Halaman Terakhir"
              >
                Terakhir ⇥
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Detail Modal Panel */}
      {selectedLog && (
        <div className="activity-modal-overlay" onClick={() => setSelectedLog(null)}>
          <div className="activity-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="activity-modal-header">
              <div className="modal-header-left">
                <span className="modal-type-icon">{getActivityIcon(selectedLog.activity_type, selectedLog.action).icon}</span>
                <div>
                  <h3 className="modal-title">{selectedLog.activity_type || 'Rincian Log Aktivitas'}</h3>
                  <span className="modal-log-id">ID Catatan: #{selectedLog.id}</span>
                </div>
              </div>
              <button className="modal-btn-close" onClick={() => setSelectedLog(null)}>✕</button>
            </div>

            <div className="activity-modal-body">
              <div className="detail-meta-grid">
                <div className="detail-meta-card">
                  <span className="detail-label">Pengguna</span>
                  <div className="detail-user-row">
                    <span className="detail-value-bold">{selectedLog.user_name}</span>
                    <span className={`user-role-tag ${selectedLog.user_role === 'Admin' ? 'role-admin' : 'role-author'}`}>
                      {selectedLog.user_role}
                    </span>
                  </div>
                  {selectedLog.user_email && (
                    <span className="detail-sub-email">{selectedLog.user_email}</span>
                  )}
                </div>

                <div className="detail-meta-card">
                  <span className="detail-label">Status Aktivitas</span>
                  <div>
                    <span className={`status-badge-chip ${getStatusBadge(selectedLog.status).class}`}>
                      <span className="status-indicator-dot" style={{ backgroundColor: getStatusBadge(selectedLog.status).dotColor }}></span>
                      {getStatusBadge(selectedLog.status).label}
                    </span>
                  </div>
                </div>

                <div className="detail-meta-card detail-full-width">
                  <span className="detail-label">Waktu Pencatatan Lengkap</span>
                  <span className="detail-value-date">
                    📅 {new Date(selectedLog.created_at).toLocaleDateString('id-ID', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                    {' — Pukul '}
                    {new Date(selectedLog.created_at).toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit'
                    })} WIB
                  </span>
                </div>

                <div className="detail-meta-card detail-full-width">
                  <span className="detail-label">Artikel Terkait</span>
                  <div className="detail-article-box">
                    <span className="article-icon-large">📰</span>
                    <span className="detail-article-name">
                      {selectedLog.article_title && selectedLog.article_title !== '-'
                        ? selectedLog.article_title
                        : 'Tidak ada artikel spesifik terkait'}
                    </span>
                  </div>
                </div>

                <div className="detail-meta-card detail-full-width">
                  <span className="detail-label">Keterangan / Alasan Tindakan</span>
                  <div className="detail-explanation-box">
                    {selectedLog.details || selectedLog.action}
                  </div>
                </div>
              </div>
            </div>

            <div className="activity-modal-footer">
              <span className="historical-guarantee-note">
                🔒 Data log ini disimpan secara historis dan tidak terhapus meskipun artikel terkait diubah.
              </span>
              <button className="btn-modal-close-action" onClick={() => setSelectedLog(null)}>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                Tutup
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
