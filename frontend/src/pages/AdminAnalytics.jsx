import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import './AdminAnalytics.css';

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
    </div>
  );
}

function SimpleBarChart({ data, keyX, keyY, label, color }) {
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
              <div className="an-bar-fill" style={{ width: `${pct}%`, background: color || '#ff6600' }} />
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
  const height = 180;
  const width = 700;
  const pad = { top: 16, right: 24, bottom: 40, left: 48 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const allVals = timeline.flatMap((d) => keys.map((k) => Number(d[k.key] || 0)));
  const maxVal = Math.max(...allVals, 1);

  const x = (i) => pad.left + (i / Math.max(timeline.length - 1, 1)) * innerW;
  const y = (v) => pad.top + innerH - (v / maxVal) * innerH;

  const toPath = (key) =>
    timeline.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(Number(d[key] || 0))}`).join(' ');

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

  // Fetch site-wide stats (cards, top articles, by category, users)
  useEffect(() => {
    setLoading(true);
    api.analyticsSite()
      .then((d) => { setSite(d); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Fetch traffic chart data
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
          </button>
        ))}
      </div>

      {/* ══ OVERVIEW ══ */}
      {activeTab === 'overview' && (
        <>
          <section className="an-section">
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
            <div className="an-popular">
              {popularPages.length === 0 && <p className="an-empty">Belum ada data kunjungan halaman.</p>}
              {popularPages.map((p, i) => (
                <div key={i} className="an-popular-row">
                  <div className="an-popular-rank">#{i + 1}</div>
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
          {/* Period Filter */}
          <section className="an-section">
            <h2 className="an-section-title">📈 Grafik Kunjungan Website</h2>
            <div className="an-filter-bar">
              {[['7','7 Hari'],['30','30 Hari'],['90','90 Hari'],['custom','Custom']].map(([v,l]) => (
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
                    { key: 'visits', label: 'Page Views', color: '#ff6600' },
                    { key: 'unique_visitors', label: 'Pengunjung Unik', color: '#3b82f6' },
                  ]}
                />
            }
          </section>

          <section className="an-section">
            <h2 className="an-section-title">🔑 Grafik Aktivitas Login</h2>
            {trafficLoading
              ? <p className="an-empty">Memuat grafik…</p>
              : <LineChart
                  timeline={loginChart}
                  keys={[
                    { key: 'admin_success', label: 'Admin Berhasil', color: '#22c55e' },
                    { key: 'author_success', label: 'Penulis Berhasil', color: '#3b82f6' },
                    { key: 'admin_failed', label: 'Admin Gagal', color: '#ef4444' },
                    { key: 'author_failed', label: 'Penulis Gagal', color: '#f59e0b' },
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
              <h2 className="an-section-title">📂 Artikel per Kategori</h2>
              <SimpleBarChart data={site?.by_category || []} keyX="category" keyY="total" color="#ff6600" />
            </section>
            <section className="an-section">
              <h2 className="an-section-title">📊 Artikel per Status</h2>
              <SimpleBarChart
                data={(site?.by_status || []).map((r) => ({ ...r, label: statusLabel[r.status] || r.status }))}
                keyX="label" keyY="total" color="#8b5cf6"
              />
            </section>
          </div>

          <section className="an-section">
            <h2 className="an-section-title">🏆 Artikel Paling Banyak Dibaca</h2>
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
                      <td>{i + 1}</td>
                      <td>{a.title}</td>
                      <td>{a.game}</td>
                      <td>{a.author}</td>
                      <td><span className="an-badge" style={{ background: statusColor[a.status] }}>{statusLabel[a.status] || a.status}</span></td>
                      <td>{fmt(a.view_count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="an-section">
            <h2 className="an-section-title">🕐 Artikel Terbaru</h2>
            <div className="an-table-wrap">
              <table className="an-table">
                <thead>
                  <tr><th>#</th><th>Judul</th><th>Kategori</th><th>Penulis</th><th>Status</th><th>Tanggal</th></tr>
                </thead>
                <tbody>
                  {(site?.recent_articles || []).map((a, i) => (
                    <tr key={a.id}>
                      <td>{i + 1}</td>
                      <td>{a.title}</td>
                      <td>{a.game}</td>
                      <td>{a.author}</td>
                      <td><span className="an-badge" style={{ background: statusColor[a.status] }}>{statusLabel[a.status] || a.status}</span></td>
                      <td>{new Date(a.date_ref).toLocaleDateString('id-ID')}</td>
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
                </thead>
                <tbody>
                  {(site?.top_contributors || []).length === 0 && (
                    <tr><td colSpan={5} className="an-td-center">Belum ada kontributor.</td></tr>
                  )}
                  {(site?.top_contributors || []).map((c, i) => (
                    <tr key={c.id}>
                      <td>{i + 1}</td>
                      <td>{c.name}</td>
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
}
