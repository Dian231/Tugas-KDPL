import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import './AdminSecurityAudit.css';

<<<<<<< HEAD
const COLOR = {
  critical: '#e04c4c',
  warning: '#f5a524',
  info: '#4c9be0',
  ok: '#3fb950',
  neutral: '#a0a1b2',
};
const severityColor = { info: COLOR.info, warning: COLOR.warning, critical: COLOR.critical };
const severityLabel = { info: 'Info', warning: 'Peringatan', critical: 'Kritis' };
const statusColor = { open: COLOR.warning, handled: COLOR.ok };
const statusLabel = { open: 'Terbuka', handled: 'Ditangani' };
const loginStatusColor = { success: COLOR.ok, failed: COLOR.critical };

const fmt = (n) => Number(n || 0).toLocaleString('id-ID');
const fmtDate = (s) => (s ? new Date(s).toLocaleString('id-ID') : '—');

function Badge({ color, children }) {
  return (
    <span className="sa-badge" style={{ '--c': color || COLOR.neutral }}>
      {children}
=======
const severityColor = { info: '#3b82f6', warning: '#f59e0b', critical: '#ef4444' };
const severityLabel = { info: 'Info', warning: 'Peringatan', critical: 'Kritis' };
const statusColor   = { open: '#f59e0b', handled: '#22c55e' };
const statusLabel   = { open: 'Terbuka', handled: 'Ditangani' };
const loginStatusColor = { success: '#22c55e', failed: '#ef4444' };

const fmt = (n) => Number(n || 0).toLocaleString('id-ID');
const fmtDate = (s) => s ? new Date(s).toLocaleString('id-ID') : '—';

function SeverityBadge({ sev }) {
  return (
    <span className="sa-badge" style={{ background: severityColor[sev] || '#94a3b8' }}>
      {severityLabel[sev] || sev}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
    </span>
  );
}

<<<<<<< HEAD
function StatusIcon({ state }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };
  if (state === 'pass')
    return (<svg {...props}><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></svg>);
  if (state === 'fail')
    return (<svg {...props}><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></svg>);
  return (<svg {...props}><path d="M12 3l10 18H2z" /><path d="M12 10v4M12 17.5h.01" /></svg>);
=======
function StatusBadge({ st, map, colorMap }) {
  return (
    <span className="sa-badge" style={{ background: colorMap[st] || '#94a3b8' }}>
      {map[st] || st}
    </span>
  );
}

function SummaryCard({ icon, label, value, accent }) {
  return (
    <div className="sa-card" style={{ '--accent': accent }}>
      <div className="sa-card__icon">{icon}</div>
      <div className="sa-card__val">{fmt(value)}</div>
      <div className="sa-card__lbl">{label}</div>
    </div>
  );
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
}

export default function AdminSecurityAudit() {
  const [activeTab, setActiveTab] = useState('events');

  // Events state
  const [events, setEvents] = useState([]);
  const [evTotal, setEvTotal] = useState(0);
  const [evPage, setEvPage] = useState(1);
  const [evSummary, setEvSummary] = useState({});
  const [evSeverity, setEvSeverity] = useState('');
  const [evStatus, setEvStatus] = useState('');
  const [evType, setEvType] = useState('');
  const [evStart, setEvStart] = useState('');
  const [evEnd, setEvEnd] = useState('');
  const [evLoading, setEvLoading] = useState(false);

  // Login history state
  const [loginLogs, setLoginLogs] = useState([]);
  const [loginTotal, setLoginTotal] = useState(0);
  const [loginPage, setLoginPage] = useState(1);
  const [loginStatus, setLoginStatus] = useState('');
  const [loginStart, setLoginStart] = useState('');
  const [loginEnd, setLoginEnd] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Checklist state
  const [checklist, setChecklist] = useState([]);
  const [checkLoading, setCheckLoading] = useState(false);

  const [error, setError] = useState('');

<<<<<<< HEAD
=======
  // ── Fetch security events ──
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  const fetchEvents = useCallback(() => {
    setEvLoading(true);
    const params = new URLSearchParams({ section: 'events', page: evPage });
    if (evSeverity) params.set('severity', evSeverity);
    if (evStatus) params.set('status', evStatus);
    if (evType) params.set('event_type', evType);
    if (evStart) params.set('start', evStart);
    if (evEnd) params.set('end', evEnd);
    api.securityAudit('?' + params.toString())
      .then((d) => {
        setEvents(d.events || []);
        setEvTotal(d.total || 0);
        setEvSummary(d.summary || {});
        setError('');
      })
      .catch((e) => setError(e.message))
      .finally(() => setEvLoading(false));
  }, [evPage, evSeverity, evStatus, evType, evStart, evEnd]);

<<<<<<< HEAD
=======
  // ── Fetch login history ──
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  const fetchLogin = useCallback(() => {
    setLoginLoading(true);
    const params = new URLSearchParams({ section: 'login_history', page: loginPage });
    if (loginStatus) params.set('status', loginStatus);
    if (loginStart) params.set('start', loginStart);
    if (loginEnd) params.set('end', loginEnd);
    api.securityAudit('?' + params.toString())
      .then((d) => {
        setLoginLogs(d.logs || []);
        setLoginTotal(d.total || 0);
        setError('');
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoginLoading(false));
  }, [loginPage, loginStatus, loginStart, loginEnd]);

<<<<<<< HEAD
=======
  // ── Fetch checklist ──
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  const fetchChecklist = useCallback(() => {
    setCheckLoading(true);
    api.securityAudit('?section=checklist')
      .then((d) => { setChecklist(d.checklist || []); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setCheckLoading(false));
  }, []);

  useEffect(() => { if (activeTab === 'events') fetchEvents(); }, [activeTab, fetchEvents]);
  useEffect(() => { if (activeTab === 'login') fetchLogin(); }, [activeTab, fetchLogin]);
  useEffect(() => { if (activeTab === 'checklist') fetchChecklist(); }, [activeTab, fetchChecklist]);

<<<<<<< HEAD
=======
  // ── Handle event ──
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  const handleEvent = async (id) => {
    if (!window.confirm('Tandai kejadian ini sebagai sudah ditangani?')) return;
    try {
      await api.securityAuditPost({ id, action: 'handle' });
      fetchEvents();
    } catch (e) {
      alert(e.message || 'Gagal menandai.');
    }
  };

  const evTotalPages = Math.ceil(evTotal / 20);
  const loginTotalPages = Math.ceil(loginTotal / 20);

<<<<<<< HEAD
  const critical7d = Number(evSummary.critical_count || 0);
  const warning7d = Number(evSummary.warning_count || 0);
  const open7d = Number(evSummary.open_count || 0);
  const secStatus = critical7d > 0 ? 'critical' : warning7d > 5 || open7d > 10 ? 'warning' : 'normal';
  const secStatusLabel = { normal: 'Normal', warning: 'Peringatan', critical: 'Kritis' };
  const secStatusColor = { normal: COLOR.ok, warning: COLOR.warning, critical: COLOR.critical };

  const stats = [
    { label: 'Kritis', sub: '7 hari', value: evSummary.critical_count, color: COLOR.critical },
    { label: 'Peringatan', sub: '7 hari', value: evSummary.warning_count, color: COLOR.warning },
    { label: 'Info', sub: '7 hari', value: evSummary.info_count, color: COLOR.info },
    { label: 'Belum ditangani', sub: 'semua', value: evSummary.open_count, color: COLOR.neutral },
  ];

  const tabs = [
    ['events', 'Security Events'],
    ['login', 'Riwayat Login'],
    ['checklist', 'Checklist'],
  ];

  const checkState = (p) => (p === true ? 'pass' : p === false ? 'fail' : 'warn');
  const checkLabel = { pass: 'Lulus', fail: 'Gagal', warn: 'Perlu cek' };

  return (
    <div className="sa-root">
      <header className="sa-header">
        <div>
          <h1 className="sa-title">Security Audit</h1>
          <p className="sa-subtitle">Pantau keamanan dan aktivitas akses EsportWiki.</p>
        </div>
        <div className="sa-status" style={{ '--c': secStatusColor[secStatus] }}>
          <span className="sa-status__dot" />
          <span className="sa-status__text">{secStatusLabel[secStatus]}</span>
          <span className="sa-status__sub">{evSummary.total || 0} event · 7 hari</span>
        </div>
      </header>

      {error && <div className="sa-error">{error}</div>}

      <div className="sa-stats">
        {stats.map((s) => (
          <div key={s.label} className="sa-stat" style={{ '--c': s.color }}>
            <div className="sa-stat__val">{fmt(s.value)}</div>
            <div className="sa-stat__lbl">{s.label}</div>
            <div className="sa-stat__sub">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="sa-tabs" role="tablist">
        {tabs.map(([t, l]) => (
          <button
            key={t}
            role="tab"
            aria-selected={activeTab === t}
            className={`sa-tab ${activeTab === t ? 'active' : ''}`}
            onClick={() => setActiveTab(t)}
          >
            {l}
          </button>
=======
  // Determine security status
  const critical7d = Number(evSummary.critical_count || 0);
  const warning7d  = Number(evSummary.warning_count || 0);
  const open7d     = Number(evSummary.open_count || 0);
  const secStatus  = critical7d > 0 ? 'critical' : warning7d > 5 || open7d > 10 ? 'warning' : 'normal';
  const secStatusLabel = { normal: '✅ Normal', warning: '⚠️ Peringatan', critical: '🚨 Kritis' };
  const secStatusColor = { normal: '#22c55e', warning: '#f59e0b', critical: '#ef4444' };

  return (
    <div className="sa-root">
      <div className="sa-header">
        <h1 className="sa-title">🛡️ Security Audit</h1>
        <p className="sa-subtitle">Monitor keamanan dan aktivitas akses website EsportWiki</p>
        <div className="sa-status-pill" style={{ background: secStatusColor[secStatus] + '22', borderColor: secStatusColor[secStatus] }}>
          <span style={{ color: secStatusColor[secStatus] }}>{secStatusLabel[secStatus]}</span>
          <span className="sa-status-pill__sub">7 hari terakhir · {evSummary.total || 0} event</span>
        </div>
      </div>

      {error && <div className="sa-error">⚠️ {error}</div>}

      {/* Summary Cards */}
      <div className="sa-cards">
        <SummaryCard icon="🚨" label="Kritis (7 hari)" value={evSummary.critical_count} accent="#ef4444" />
        <SummaryCard icon="⚠️" label="Peringatan (7 hari)" value={evSummary.warning_count} accent="#f59e0b" />
        <SummaryCard icon="ℹ️" label="Info (7 hari)" value={evSummary.info_count} accent="#3b82f6" />
        <SummaryCard icon="📂" label="Belum Ditangani" value={evSummary.open_count} accent="#94a3b8" />
      </div>

      {/* Tabs */}
      <div className="sa-tabs">
        {[['events','🔐 Security Events'],['login','🔑 Riwayat Login'],['checklist','✅ Security Checklist']].map(([t, l]) => (
          <button key={t} className={`sa-tab ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>{l}</button>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
        ))}
      </div>

      {/* ══ SECURITY EVENTS ══ */}
      {activeTab === 'events' && (
        <section className="sa-section">
          <div className="sa-filter-bar">
            <select className="sa-select" value={evSeverity} onChange={(e) => { setEvSeverity(e.target.value); setEvPage(1); }}>
<<<<<<< HEAD
              <option value="">Semua tingkat</option>
=======
              <option value="">Semua Tingkat</option>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              <option value="info">Info</option>
              <option value="warning">Peringatan</option>
              <option value="critical">Kritis</option>
            </select>
            <select className="sa-select" value={evStatus} onChange={(e) => { setEvStatus(e.target.value); setEvPage(1); }}>
<<<<<<< HEAD
              <option value="">Semua status</option>
=======
              <option value="">Semua Status</option>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              <option value="open">Terbuka</option>
              <option value="handled">Ditangani</option>
            </select>
            <input type="text" className="sa-input" placeholder="Jenis event…" value={evType} onChange={(e) => { setEvType(e.target.value); setEvPage(1); }} />
            <input type="date" className="sa-date" value={evStart} onChange={(e) => { setEvStart(e.target.value); setEvPage(1); }} />
<<<<<<< HEAD
            <span className="sa-sep">–</span>
            <input type="date" className="sa-date" value={evEnd} onChange={(e) => { setEvEnd(e.target.value); setEvPage(1); }} />
            <button className="sa-btn-apply" onClick={fetchEvents}>Terapkan</button>
=======
            <span className="sa-sep">—</span>
            <input type="date" className="sa-date" value={evEnd} onChange={(e) => { setEvEnd(e.target.value); setEvPage(1); }} />
            <button className="sa-btn-apply" onClick={fetchEvents}>Filter</button>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
          </div>

          {evLoading ? <p className="sa-empty">Memuat…</p> : (
            <>
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead>
                    <tr>
<<<<<<< HEAD
                      <th>#</th><th>Waktu</th><th>Jenis event</th><th>Tingkat</th>
=======
                      <th>#</th><th>Waktu</th><th>Jenis Event</th><th>Tingkat</th>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                      <th>Pengguna</th><th>IP</th><th>Detail</th><th>Status</th><th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.length === 0 && (
                      <tr><td colSpan={9} className="sa-td-center">Belum ada security event.</td></tr>
                    )}
                    {events.map((ev) => (
                      <tr key={ev.id}>
<<<<<<< HEAD
                        <td className="sa-muted">{ev.id}</td>
                        <td className="sa-nowrap">{fmtDate(ev.created_at)}</td>
                        <td><code className="sa-code">{ev.event_type}</code></td>
                        <td><Badge color={severityColor[ev.severity]}>{severityLabel[ev.severity] || ev.severity}</Badge></td>
                        <td>{ev.user_email || <span className="sa-muted">—</span>}</td>
                        <td className="sa-nowrap">{ev.ip_address || '—'}</td>
                        <td className="sa-detail">{ev.details}</td>
                        <td><Badge color={statusColor[ev.status]}>{statusLabel[ev.status] || ev.status}</Badge></td>
=======
                        <td>{ev.id}</td>
                        <td className="sa-nowrap">{fmtDate(ev.created_at)}</td>
                        <td><code className="sa-code">{ev.event_type}</code></td>
                        <td><SeverityBadge sev={ev.severity} /></td>
                        <td>{ev.user_email || <span className="sa-muted">—</span>}</td>
                        <td className="sa-nowrap">{ev.ip_address || '—'}</td>
                        <td className="sa-detail">{ev.details}</td>
                        <td><StatusBadge st={ev.status} map={statusLabel} colorMap={statusColor} /></td>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                        <td>
                          {ev.status === 'open' && (
                            <button className="sa-btn-handle" onClick={() => handleEvent(ev.id)}>Tangani</button>
                          )}
                          {ev.status === 'handled' && (
                            <span className="sa-muted">oleh {ev.handled_by_name || 'Admin'}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="sa-pagination">
<<<<<<< HEAD
                <button disabled={evPage <= 1} onClick={() => setEvPage((p) => p - 1)} aria-label="Sebelumnya">‹</button>
                <span>Halaman {evPage} / {evTotalPages || 1}</span>
                <button disabled={evPage >= evTotalPages} onClick={() => setEvPage((p) => p + 1)} aria-label="Berikutnya">›</button>
=======
                <button disabled={evPage <= 1} onClick={() => setEvPage((p) => p - 1)}>‹</button>
                <span>Halaman {evPage} / {evTotalPages || 1}</span>
                <button disabled={evPage >= evTotalPages} onClick={() => setEvPage((p) => p + 1)}>›</button>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </div>
            </>
          )}
        </section>
      )}

      {/* ══ LOGIN HISTORY ══ */}
      {activeTab === 'login' && (
        <section className="sa-section">
          <div className="sa-filter-bar">
            <select className="sa-select" value={loginStatus} onChange={(e) => { setLoginStatus(e.target.value); setLoginPage(1); }}>
<<<<<<< HEAD
              <option value="">Semua status</option>
=======
              <option value="">Semua Status</option>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              <option value="success">Berhasil</option>
              <option value="failed">Gagal</option>
            </select>
            <input type="date" className="sa-date" value={loginStart} onChange={(e) => { setLoginStart(e.target.value); setLoginPage(1); }} />
<<<<<<< HEAD
            <span className="sa-sep">–</span>
            <input type="date" className="sa-date" value={loginEnd} onChange={(e) => { setLoginEnd(e.target.value); setLoginPage(1); }} />
            <button className="sa-btn-apply" onClick={fetchLogin}>Terapkan</button>
=======
            <span className="sa-sep">—</span>
            <input type="date" className="sa-date" value={loginEnd} onChange={(e) => { setLoginEnd(e.target.value); setLoginPage(1); }} />
            <button className="sa-btn-apply" onClick={fetchLogin}>Filter</button>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
          </div>

          {loginLoading ? <p className="sa-empty">Memuat…</p> : (
            <>
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead>
                    <tr><th>#</th><th>Waktu</th><th>Nama</th><th>Email</th><th>Role</th><th>Status</th><th>IP</th><th>Keterangan</th></tr>
                  </thead>
                  <tbody>
                    {loginLogs.length === 0 && (
                      <tr><td colSpan={8} className="sa-td-center">Belum ada riwayat login.</td></tr>
                    )}
                    {loginLogs.map((l) => (
                      <tr key={l.id}>
<<<<<<< HEAD
                        <td className="sa-muted">{l.id}</td>
=======
                        <td>{l.id}</td>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                        <td className="sa-nowrap">{fmtDate(l.created_at)}</td>
                        <td>{l.user_name || <span className="sa-muted">—</span>}</td>
                        <td>{l.email}</td>
                        <td><span className="sa-role">{l.role}</span></td>
                        <td>
<<<<<<< HEAD
                          <Badge color={loginStatusColor[l.status]}>
                            {l.status === 'success' ? 'Berhasil' : 'Gagal'}
                          </Badge>
                        </td>
                        <td className="sa-nowrap">{l.ip_address || '—'}</td>
=======
                          <span className="sa-badge" style={{ background: loginStatusColor[l.status] }}>
                            {l.status === 'success' ? 'Berhasil' : 'Gagal'}
                          </span>
                        </td>
                        <td>{l.ip_address || '—'}</td>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                        <td className="sa-detail">{l.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="sa-pagination">
<<<<<<< HEAD
                <button disabled={loginPage <= 1} onClick={() => setLoginPage((p) => p - 1)} aria-label="Sebelumnya">‹</button>
                <span>Halaman {loginPage} / {loginTotalPages || 1}</span>
                <button disabled={loginPage >= loginTotalPages} onClick={() => setLoginPage((p) => p + 1)} aria-label="Berikutnya">›</button>
=======
                <button disabled={loginPage <= 1} onClick={() => setLoginPage((p) => p - 1)}>‹</button>
                <span>Halaman {loginPage} / {loginTotalPages || 1}</span>
                <button disabled={loginPage >= loginTotalPages} onClick={() => setLoginPage((p) => p + 1)}>›</button>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
              </div>
            </>
          )}
        </section>
      )}

      {/* ══ SECURITY CHECKLIST ══ */}
      {activeTab === 'checklist' && (
        <section className="sa-section">
          <p className="sa-check-intro">
<<<<<<< HEAD
            Hasil pemeriksaan implementasi kode aktual, bukan penilaian otomatis.
          </p>
          {checkLoading ? <p className="sa-empty">Memuat…</p> : (
            <div className="sa-checklist">
              {checklist.map((item) => {
                const st = checkState(item.passed);
                return (
                  <div key={item.id} className={`sa-check-item ${st}`}>
                    <div className="sa-check-icon"><StatusIcon state={st} /></div>
                    <div className="sa-check-body">
                      <div className="sa-check-top">
                        <span className="sa-check-name">{item.name}</span>
                        <span className="sa-check-cat">{item.category}</span>
                        <span className={`sa-check-pill ${st}`}>{checkLabel[st]}</span>
                      </div>
                      <p className="sa-check-desc">{item.description}</p>
                      {item.evidence && (
                        <p className="sa-check-evidence"><strong>Bukti:</strong> {item.evidence}</p>
                      )}
                      {item.recommendation && (
                        <p className="sa-check-rec"><strong>Rekomendasi:</strong> {item.recommendation}</p>
                      )}
                    </div>
                  </div>
                );
              })}
=======
            Checklist di bawah ini berdasarkan pemeriksaan implementasi kode aktual. Bukan penilaian otomatis.
          </p>
          {checkLoading ? <p className="sa-empty">Memuat…</p> : (
            <div className="sa-checklist">
              {checklist.map((item) => (
                <div key={item.id} className={`sa-check-item ${item.passed === true ? 'pass' : item.passed === false ? 'fail' : 'warn'}`}>
                  <div className="sa-check-icon">
                    {item.passed === true ? '✅' : item.passed === false ? '❌' : '⚠️'}
                  </div>
                  <div className="sa-check-body">
                    <div className="sa-check-top">
                      <span className="sa-check-cat">{item.category}</span>
                      <span className="sa-check-name">{item.name}</span>
                      <span className={`sa-check-pill ${item.passed === true ? 'pass' : item.passed === false ? 'fail' : 'warn'}`}>
                        {item.passed === true ? 'LULUS' : item.passed === false ? 'GAGAL' : 'PERLU CEK'}
                      </span>
                    </div>
                    <p className="sa-check-desc">{item.description}</p>
                    <p className="sa-check-evidence"><strong>Bukti:</strong> {item.evidence}</p>
                    {item.recommendation && (
                      <p className="sa-check-rec">💡 <strong>Rekomendasi:</strong> {item.recommendation}</p>
                    )}
                  </div>
                </div>
              ))}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
            </div>
          )}
        </section>
      )}
    </div>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
