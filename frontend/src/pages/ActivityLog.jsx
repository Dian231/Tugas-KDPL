import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../api';
import './ActivityLog.css';

const fmt = (n) => Number(n ?? 0).toLocaleString('id-ID');

// Posisi tooltip supaya tidak terpotong di tepi grafik
const tipTransform = (pct) =>
  pct < 15 ? 'translate(0, -100%)' : pct > 85 ? 'translate(-100%, -100%)' : 'translate(-50%, -100%)';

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

  // Tutup modal dengan tombol Esc
  useEffect(() => {
    if (!selectedLog) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedLog(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedLog]);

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
  };

  const getStatusBadge = (status = '') => {
    const s = status.toLowerCase();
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

  const uniquePathD = useMemo(() => {
    if (trafficPoints.length === 0) return '';
    return trafficPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.yUnique}`).join(' ');
  }, [trafficPoints]);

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

      const hAdmin = ((d.admin_success || 0) / maxLoginVal) * chartH;
      const hAuthor = ((d.author_success || 0) / maxLoginVal) * chartH;
      const hFailed = (((d.admin_failed || 0) + (d.author_failed || 0)) / maxLoginVal) * chartH;

      const baseY = barChartHeight - barPadY;

      return {
        ...d,
        index: i,
        centerX,
        adminBar: { x: centerX - barWidth * 1.5, y: baseY - hAdmin, width: barWidth, height: hAdmin },
        authorBar: { x: centerX - barWidth * 0.5, y: baseY - hAuthor, width: barWidth, height: hAuthor },
        failedBar: { x: centerX + barWidth * 0.5, y: baseY - hFailed, width: barWidth, height: hFailed },
      };
    });
  }, [loginData, maxLoginVal]);

  const hasTrafficData = trafficData.some(d => d.visits > 0 || d.unique_visitors > 0);
  const hasLoginData = loginData.some(d => (d.admin_success || 0) + (d.author_success || 0) + (d.admin_failed || 0) + (d.author_failed || 0) > 0);

  if (loading) {
    return (
      <div className="activity-log-wrapper">
        <p className="al-loading" role="status">Memuat log aktivitas dan analitik…</p>
      </div>
    );
  }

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
                />
              </div>
            )}
          </div>
        </div>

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
              </button>
            </div>
          </div>

          {analyticsLoading ? (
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
                          {val}
                        </text>
                      </g>
                    );
                  })}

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
                    </div>
                  </div>
                )}
              </div>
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
            )}
          </div>
        </div>
      </section>

      {/* Riwayat tindakan */}
      <section className="al-section" aria-labelledby="al-audit-title">
        <div className="al-section-head">
          <h2 id="al-audit-title" className="al-h2">Riwayat tindakan</h2>
          {hasActiveFilters && (
            <button type="button" className="al-link" onClick={handleResetFilters}>
              Hapus semua filter
            </button>
          )}
        </div>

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
              {activityTypeOptions.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div className="al-field">
            <label htmlFor="al-user">Pengguna</label>
            <select id="al-user" className="al-input" value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)}>
              <option value="ALL">Semua</option>
              {uniqueUsers.map(u => (
                <option key={u.name} value={u.name}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          <div className="al-field">
            <label htmlFor="al-status">Status</label>
            <select id="al-status" className="al-input" value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
              <option value="ALL">Semua</option>
              <option value="Berhasil">Berhasil</option>
              <option value="Menunggu Persetujuan">Menunggu persetujuan</option>
              <option value="Perlu Revisi">Perlu revisi</option>
              <option value="Ditolak">Ditolak</option>
            </select>
          </div>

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
              </tr>
            </thead>
            <tbody>
              {paginatedLogs.map((log, index) => {
                const itemNo = (currentPage - 1) * pageSize + index + 1;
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
                      </button>
                    </td>
                  </tr>
                );
              })}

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
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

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
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}