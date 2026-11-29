import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import './AdminAnalytics.css';

<<<<<<< HEAD
const COLOR = {
  accent: '#ff4d00',
  ok: '#3fb950',
  warn: '#f5a524',
  bad: '#e04c4c',
  info: '#4c9be0',
  neutral: '#a0a1b2',
};

const fmt = (n) => Number(n || 0).toLocaleString('id-ID');
const statusLabel = { published: 'Terbit', draft: 'Draft', pending: 'Pending', rejected: 'Ditolak' };
const statusColor = {
  published: COLOR.ok,
  draft: COLOR.neutral,
  pending: COLOR.warn,
  rejected: COLOR.bad,
};

const TAB_ICONS = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  traffic: <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />,
  articles: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .6 3.2 2.3 3.5 5.2" /></>,
};

function TabIcon({ name }) {
  return (
    <svg
      className="an-tab__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {TAB_ICONS[name]}
    </svg>
  );
}

function StatGrid({ items }) {
  return (
    <div className="an-stats">
      {items.map((it) => (
        <div key={it.label} className="an-stat" style={{ '--c': it.color }}>
          <div className="an-stat__val">{fmt(it.value)}</div>
          <div className="an-stat__lbl">{it.label}</div>
        </div>
      ))}
=======
/* ── small helpers ── */
const fmt = (n) => Number(n || 0).toLocaleString('id-ID');
const statusLabel = { published: 'Terbit', draft: 'Draft', pending: 'Pending', rejected: 'Ditolak' };
const statusColor = { published: '#22c55e', draft: '#94a3b8', pending: '#f59e0b', rejected: '#ef4444' };

function StatCard({ icon, label, value, sub, accent }) {
  return (
    <div className="an-card" style={{ '--accent': accent || '#ff6600' }}>
      <div className="an-card__icon">{icon}</div>
      <div className="an-card__body">
        <div className="an-card__value">{fmt(value)}</div>
        <div className="an-card__label">{label}</div>
        {sub && <div className="an-card__sub">{sub}</div>}
      </div>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
    </div>
  );
}

<<<<<<< HEAD
function SimpleBarChart({ data, keyX, keyY, color }) {
=======
function SimpleBarChart({ data, keyX, keyY, label, color }) {
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  if (!data || data.length === 0) return <p className="an-empty">Belum ada data.</p>;
  const max = Math.max(...data.map((d) => Number(d[keyY] || 0)), 1);
  return (
    <div className="an-bar-chart">
      {data.map((d, i) => {
        const pct = Math.round((Number(d[keyY] || 0) / max) * 100);
        return (
          <div key={i} className="an-bar-row">
            <div className="an-bar-name" title={d[keyX]}>{d[keyX]}</div>
            <div className="an-bar-track">
<<<<<<< HEAD
              <div className="an-bar-fill" style={{ width: `${pct}%`, background: color || COLOR.accent }} />
=======
              <div className="an-bar-fill" style={{ width: `${pct}%`, background: color || '#ff6600' }} />
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
            </div>
            <div className="an-bar-val">{fmt(d[keyY])}</div>
          </div>
        );
      })}
    </div>
  );
}

function LineChart({ timeline, keys }) {
  if (!timeline || timeline.length === 0) return <p className="an-empty">Belum ada data kunjungan.</p>;
<<<<<<< HEAD
  const height = 200;
  const width = 700;
  const pad = { top: 14, right: 20, bottom: 28, left: 44 };
=======
  const height = 180;
  const width = 700;
  const pad = { top: 16, right: 24, bottom: 40, left: 48 };
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const allVals = timeline.flatMap((d) => keys.map((k) => Number(d[k.key] || 0)));
  const maxVal = Math.max(...allVals, 1);

  const x = (i) => pad.left + (i / Math.max(timeline.length - 1, 1)) * innerW;
  const y = (v) => pad.top + innerH - (v / maxVal) * innerH;

  const toPath = (key) =>
    timeline.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(Number(d[key] || 0))}`).join(' ');

<<<<<<< HEAD
  const toArea = (key) =>
    `${toPath(key)} L${x(timeline.length - 1)},${pad.top + innerH} L${x(0)},${pad.top + innerH} Z`;

  const step = Math.ceil(timeline.length / 12);

  return (
    <div className="an-chart">
      <div className="an-legend">
        {keys.map((k) => (
          <span key={k.key} className="an-legend__item">
            <i style={{ background: k.color }} />
            {k.label}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="an-line-chart" preserveAspectRatio="xMidYMid meet">
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const yPos = pad.top + innerH - f * innerH;
          return (
            <g key={f}>
              <line x1={pad.left} y1={yPos} x2={pad.left + innerW} y2={yPos} stroke="#2e2f44" strokeWidth="1" />
              <text x={pad.left - 8} y={yPos + 4} textAnchor="end" fill="#7d7f95" fontSize="10">
                {Math.round(f * maxVal)}
              </text>
            </g>
          );
        })}
        {keys.length <= 2 && keys.map((k) => (
          <path key={`a-${k.key}`} d={toArea(k.key)} fill={k.color} opacity="0.08" />
        ))}
        {keys.map((k) => (
          <path
            key={k.key}
            d={toPath(k.key)}
            fill="none"
            stroke={k.color}
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        {timeline.map((d, i) =>
          i % step === 0 ? (
            <text key={i} x={x(i)} y={height - 8} textAnchor="middle" fill="#7d7f95" fontSize="9.5">
              {d.label}
            </text>
          ) : null
        )}
      </svg>
    </div>
  );
}

function Badge({ color, children }) {
  return (
    <span className="an-badge" style={{ '--c': color || COLOR.neutral }}>
      {children}
    </span>
=======
  // Show max ~12 labels
  const step = Math.ceil(timeline.length / 12);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="an-line-chart" preserveAspectRatio="xMidYMid meet">
      {/* Y grid */}
      {[0, 0.25, 0.5, 0.75, 1].map((f) => {
        const yPos = pad.top + innerH - f * innerH;
        return (
          <g key={f}>
            <line x1={pad.left} y1={yPos} x2={pad.left + innerW} y2={yPos} stroke="#2d3748" strokeWidth="1" />
            <text x={pad.left - 6} y={yPos + 4} textAnchor="end" fill="#94a3b8" fontSize="10">
              {Math.round(f * maxVal)}
            </text>
          </g>
        );
      })}
      {/* Lines */}
      {keys.map((k) => (
        <path key={k.key} d={toPath(k.key)} fill="none" stroke={k.color} strokeWidth="2" />
      ))}
      {/* X Labels */}
      {timeline.map((d, i) =>
        i % step === 0 ? (
          <text key={i} x={x(i)} y={height - 6} textAnchor="middle" fill="#94a3b8" fontSize="9">
            {d.label}
          </text>
        ) : null
      )}
      {/* Legend */}
      {keys.map((k, i) => (
        <g key={k.key} transform={`translate(${pad.left + i * 140}, ${height - 42})`}>
          <rect x={0} y={0} width={12} height={4} fill={k.color} rx={2} />
          <text x={16} y={8} fill="#cbd5e1" fontSize="10">{k.label}</text>
        </g>
      ))}
    </svg>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  );
}

export default function AdminAnalytics() {
  const [site, setSite] = useState(null);
  const [traffic, setTraffic] = useState(null);
  const [period, setPeriod] = useState('7');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [loading, setLoading] = useState(true);
  const [trafficLoading, setTrafficLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

<<<<<<< HEAD
=======
  // Fetch site-wide stats (cards, top articles, by category, users)
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  useEffect(() => {
    setLoading(true);
    api.analyticsSite()
      .then((d) => { setSite(d); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

<<<<<<< HEAD
=======
  // Fetch traffic chart data
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  const fetchTraffic = useCallback(() => {
    setTrafficLoading(true);
    const params = { period };
    if (period === 'custom' && customStart && customEnd) {
      params.start_date = customStart;
      params.end_date = customEnd;
    }
    api.analytics(params)
      .then((d) => { setTraffic(d); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setTrafficLoading(false));
  }, [period, customStart, customEnd]);

  useEffect(() => { fetchTraffic(); }, [fetchTraffic]);

  if (loading) return (
    <div className="an-loading">
      <div className="an-spinner" />
      <p>Memuat analytics…</p>
    </div>
  );

  const s = site?.site_stats || {};
  const us = site?.user_stats || {};
  const timeline = traffic?.traffic_chart || [];
  const loginChart = traffic?.login_chart || [];
  const popularPages = traffic?.popular_pages || [];

<<<<<<< HEAD
  const tabs = [
    ['overview', 'Overview'],
    ['traffic', 'Kunjungan'],
    ['articles', 'Artikel'],
    ['users', 'Pengguna'],
  ];

  return (
    <div className="an-root">
      <header className="an-header">
        <h1 className="an-title">Analytics</h1>
        <p className="an-subtitle">Pantau perkembangan website EsportWiki.</p>
      </header>

      {error && <div className="an-error">{error}</div>}

      <div className="an-tabs" role="tablist">
        {tabs.map(([t, l]) => (
          <button
            key={t}
            role="tab"
            aria-selected={activeTab === t}
            className={`an-tab ${activeTab === t ? 'active' : ''}`}
            onClick={() => setActiveTab(t)}
          >
            <TabIcon name={t} />
            {l}
=======
  return (
    <div className="an-root">
      <div className="an-header">
        <div className="an-header__left">
          <h1 className="an-title">📊 Analytics Dashboard</h1>
          <p className="an-subtitle">Pantau perkembangan website EsportWiki secara real-time</p>
        </div>
      </div>

      {error && <div className="an-error">⚠️ {error}</div>}

      {/* ── Tab Nav ── */}
      <div className="an-tabs">
        {['overview','traffic','articles','users'].map((t) => (
          <button
            key={t}
            className={`an-tab ${activeTab === t ? 'active' : ''}`}
            onClick={() => setActiveTab(t)}
          >
            {t === 'overview' ? '🏠 Overview'
            : t === 'traffic' ? '📈 Kunjungan'
            : t === 'articles' ? '📄 Artikel'
            : '👥 Pengguna'}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
          </button>
        ))}
      </div>

      {/* ══ OVERVIEW ══ */}
      {activeTab === 'overview' && (
        <>
          <section className="an-section">
<<<<<<< HEAD
            <h2 className="an-section-title">Statistik website</h2>
            <StatGrid
              items={[
                { label: 'Total kunjungan', value: s.total_visits, color: COLOR.accent },
                { label: 'Pengunjung unik', value: s.unique_visitors, color: COLOR.info },
                { label: 'Total artikel', value: s.total_articles, color: '#e0e0e6' },
                { label: 'Artikel terbit', value: s.published_articles, color: COLOR.ok },
                { label: 'Menunggu persetujuan', value: s.pending_articles, color: COLOR.warn },
                { label: 'Total user', value: s.total_users, color: '#e0e0e6' },
                { label: 'Kontributor aktif', value: s.active_contributors, color: COLOR.info },
              ]}
            />
          </section>

          <section className="an-section">
            <h2 className="an-section-title">Halaman terpopuler</h2>
=======
            <h2 className="an-section-title">📌 Statistik Website</h2>
            <div className="an-cards">
              <StatCard icon="👁️" label="Total Kunjungan" value={s.total_visits} accent="#ff6600" />
              <StatCard icon="🧑‍💻" label="Pengunjung Unik" value={s.unique_visitors} accent="#3b82f6" />
              <StatCard icon="📰" label="Total Artikel" value={s.total_articles} accent="#8b5cf6" />
              <StatCard icon="✅" label="Artikel Terbit" value={s.published_articles} accent="#22c55e" />
              <StatCard icon="⏳" label="Menunggu Persetujuan" value={s.pending_articles} accent="#f59e0b" />
              <StatCard icon="👤" label="Total User" value={s.total_users} accent="#06b6d4" />
              <StatCard icon="✍️" label="Kontributor Aktif" value={s.active_contributors} accent="#ec4899" />
            </div>
          </section>

          <section className="an-section">
            <h2 className="an-section-title">🔥 Halaman Terpopuler</h2>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
            <div className="an-popular">
              {popularPages.length === 0 && <p className="an-empty">Belum ada data kunjungan halaman.</p>}
              {popularPages.map((p, i) => (
                <div key={i} className="an-popular-row">
<<<<<<< HEAD
                  <div className="an-popular-rank">{i + 1}</div>
=======
                  <div className="an-popular-rank">#{i + 1}</div>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                  <div className="an-popular-info">
                    <div className="an-popular-title">{p.page_title || p.page_url}</div>
                    <div className="an-popular-url">{p.page_url}</div>
                  </div>
                  <div className="an-popular-bar-wrap">
                    <div className="an-popular-bar" style={{ width: `${p.percentage}%` }} />
                  </div>
                  <div className="an-popular-count">
                    <strong>{fmt(p.visits)}</strong>
                    <span>{p.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* ══ TRAFFIC ══ */}
      {activeTab === 'traffic' && (
        <>
<<<<<<< HEAD
          <section className="an-section">
            <h2 className="an-section-title">Grafik kunjungan</h2>
            <div className="an-filter-bar">
              {[['7', '7 hari'], ['30', '30 hari'], ['90', '90 hari'], ['custom', 'Custom']].map(([v, l]) => (
=======
          {/* Period Filter */}
          <section className="an-section">
            <h2 className="an-section-title">📈 Grafik Kunjungan Website</h2>
            <div className="an-filter-bar">
              {[['7','7 Hari'],['30','30 Hari'],['90','90 Hari'],['custom','Custom']].map(([v,l]) => (
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                <button
                  key={v}
                  className={`an-period-btn ${period === v ? 'active' : ''}`}
                  onClick={() => setPeriod(v)}
                >{l}</button>
              ))}
              {period === 'custom' && (
                <>
                  <input type="date" className="an-date-input" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
                  <span className="an-date-sep">s/d</span>
                  <input type="date" className="an-date-input" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
                  <button className="an-apply-btn" onClick={fetchTraffic}>Terapkan</button>
                </>
              )}
            </div>
            {trafficLoading
              ? <p className="an-empty">Memuat grafik…</p>
              : <LineChart
                  timeline={timeline}
                  keys={[
<<<<<<< HEAD
                    { key: 'visits', label: 'Page views', color: COLOR.accent },
                    { key: 'unique_visitors', label: 'Pengunjung unik', color: COLOR.info },
=======
                    { key: 'visits', label: 'Page Views', color: '#ff6600' },
                    { key: 'unique_visitors', label: 'Pengunjung Unik', color: '#3b82f6' },
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                  ]}
                />
            }
          </section>

          <section className="an-section">
<<<<<<< HEAD
            <h2 className="an-section-title">Aktivitas login</h2>
=======
            <h2 className="an-section-title">🔑 Grafik Aktivitas Login</h2>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
            {trafficLoading
              ? <p className="an-empty">Memuat grafik…</p>
              : <LineChart
                  timeline={loginChart}
                  keys={[
<<<<<<< HEAD
                    { key: 'admin_success', label: 'Admin berhasil', color: COLOR.ok },
                    { key: 'author_success', label: 'Penulis berhasil', color: COLOR.info },
                    { key: 'admin_failed', label: 'Admin gagal', color: COLOR.bad },
                    { key: 'author_failed', label: 'Penulis gagal', color: COLOR.warn },
=======
                    { key: 'admin_success', label: 'Admin Berhasil', color: '#22c55e' },
                    { key: 'author_success', label: 'Penulis Berhasil', color: '#3b82f6' },
                    { key: 'admin_failed', label: 'Admin Gagal', color: '#ef4444' },
                    { key: 'author_failed', label: 'Penulis Gagal', color: '#f59e0b' },
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                  ]}
                />
            }
          </section>
        </>
      )}

      {/* ══ ARTICLES ══ */}
      {activeTab === 'articles' && (
        <>
          <div className="an-two-col">
            <section className="an-section">
<<<<<<< HEAD
              <h2 className="an-section-title">Artikel per kategori</h2>
              <SimpleBarChart data={site?.by_category || []} keyX="category" keyY="total" color={COLOR.accent} />
            </section>
            <section className="an-section">
              <h2 className="an-section-title">Artikel per status</h2>
              <SimpleBarChart
                data={(site?.by_status || []).map((r) => ({ ...r, label: statusLabel[r.status] || r.status }))}
                keyX="label" keyY="total" color={COLOR.info}
=======
              <h2 className="an-section-title">📂 Artikel per Kategori</h2>
              <SimpleBarChart data={site?.by_category || []} keyX="category" keyY="total" color="#ff6600" />
            </section>
            <section className="an-section">
              <h2 className="an-section-title">📊 Artikel per Status</h2>
              <SimpleBarChart
                data={(site?.by_status || []).map((r) => ({ ...r, label: statusLabel[r.status] || r.status }))}
                keyX="label" keyY="total" color="#8b5cf6"
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              />
            </section>
          </div>

          <section className="an-section">
<<<<<<< HEAD
            <h2 className="an-section-title">Paling banyak dibaca</h2>
=======
            <h2 className="an-section-title">🏆 Artikel Paling Banyak Dibaca</h2>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
            <div className="an-table-wrap">
              <table className="an-table">
                <thead>
                  <tr>
                    <th>#</th><th>Judul</th><th>Kategori</th><th>Penulis</th><th>Status</th><th>Views</th>
                  </tr>
                </thead>
                <tbody>
                  {(site?.top_articles || []).length === 0 && (
                    <tr><td colSpan={6} className="an-td-center">Belum ada data.</td></tr>
                  )}
                  {(site?.top_articles || []).map((a, i) => (
                    <tr key={a.id}>
<<<<<<< HEAD
                      <td className="an-muted">{i + 1}</td>
                      <td className="an-strong">{a.title}</td>
                      <td>{a.game}</td>
                      <td>{a.author}</td>
                      <td><Badge color={statusColor[a.status]}>{statusLabel[a.status] || a.status}</Badge></td>
=======
                      <td>{i + 1}</td>
                      <td>{a.title}</td>
                      <td>{a.game}</td>
                      <td>{a.author}</td>
                      <td><span className="an-badge" style={{ background: statusColor[a.status] }}>{statusLabel[a.status] || a.status}</span></td>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                      <td>{fmt(a.view_count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="an-section">
<<<<<<< HEAD
            <h2 className="an-section-title">Artikel terbaru</h2>
=======
            <h2 className="an-section-title">🕐 Artikel Terbaru</h2>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
            <div className="an-table-wrap">
              <table className="an-table">
                <thead>
                  <tr><th>#</th><th>Judul</th><th>Kategori</th><th>Penulis</th><th>Status</th><th>Tanggal</th></tr>
                </thead>
                <tbody>
                  {(site?.recent_articles || []).map((a, i) => (
                    <tr key={a.id}>
<<<<<<< HEAD
                      <td className="an-muted">{i + 1}</td>
                      <td className="an-strong">{a.title}</td>
                      <td>{a.game}</td>
                      <td>{a.author}</td>
                      <td><Badge color={statusColor[a.status]}>{statusLabel[a.status] || a.status}</Badge></td>
                      <td className="an-nowrap">{new Date(a.date_ref).toLocaleDateString('id-ID')}</td>
=======
                      <td>{i + 1}</td>
                      <td>{a.title}</td>
                      <td>{a.game}</td>
                      <td>{a.author}</td>
                      <td><span className="an-badge" style={{ background: statusColor[a.status] }}>{statusLabel[a.status] || a.status}</span></td>
                      <td>{new Date(a.date_ref).toLocaleDateString('id-ID')}</td>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* ══ USERS ══ */}
      {activeTab === 'users' && (
        <>
          <section className="an-section">
<<<<<<< HEAD
            <h2 className="an-section-title">Statistik pengguna</h2>
            <StatGrid
              items={[
                { label: 'Total user terdaftar', value: us.total_users, color: COLOR.accent },
                { label: 'User aktif (30 hari)', value: us.active_users_30d, color: COLOR.ok },
                { label: 'User baru (30 hari)', value: us.new_users_30d, color: COLOR.info },
              ]}
            />
          </section>

          <section className="an-section">
            <h2 className="an-section-title">Kontributor paling aktif</h2>
            <div className="an-table-wrap">
              <table className="an-table">
                <thead>
                  <tr><th>#</th><th>Nama</th><th>Email</th><th>Dikirim</th><th>Terbit</th></tr>
=======
            <h2 className="an-section-title">👥 Statistik Pengguna</h2>
            <div className="an-cards">
              <StatCard icon="👤" label="Total User Terdaftar" value={us.total_users} accent="#06b6d4" />
              <StatCard icon="🟢" label="User Aktif (30 hari)" value={us.active_users_30d} accent="#22c55e" />
              <StatCard icon="🆕" label="User Baru (30 hari)" value={us.new_users_30d} accent="#f59e0b" />
            </div>
          </section>

          <section className="an-section">
            <h2 className="an-section-title">🏅 Kontributor Paling Aktif</h2>
            <div className="an-table-wrap">
              <table className="an-table">
                <thead>
                  <tr><th>#</th><th>Nama</th><th>Email</th><th>Artikel Dikirim</th><th>Artikel Terbit</th></tr>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                </thead>
                <tbody>
                  {(site?.top_contributors || []).length === 0 && (
                    <tr><td colSpan={5} className="an-td-center">Belum ada kontributor.</td></tr>
                  )}
                  {(site?.top_contributors || []).map((c, i) => (
                    <tr key={c.id}>
<<<<<<< HEAD
                      <td className="an-muted">{i + 1}</td>
                      <td className="an-strong">{c.name}</td>
=======
                      <td>{i + 1}</td>
                      <td>{c.name}</td>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                      <td>{c.email}</td>
                      <td>{fmt(c.articles_submitted)}</td>
                      <td>{fmt(c.articles_published)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
