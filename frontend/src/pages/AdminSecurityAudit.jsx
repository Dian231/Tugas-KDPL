import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import './AdminSecurityAudit.css';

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
    </span>
  );
}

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

  // ── Fetch security events ──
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

  // ── Fetch login history ──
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

  // ── Fetch checklist ──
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

  // ── Handle event ──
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
        ))}
      </div>

      {/* ══ SECURITY EVENTS ══ */}
      {activeTab === 'events' && (
        <section className="sa-section">
          <div className="sa-filter-bar">
            <select className="sa-select" value={evSeverity} onChange={(e) => { setEvSeverity(e.target.value); setEvPage(1); }}>
              <option value="">Semua Tingkat</option>
              <option value="info">Info</option>
              <option value="warning">Peringatan</option>
              <option value="critical">Kritis</option>
            </select>
            <select className="sa-select" value={evStatus} onChange={(e) => { setEvStatus(e.target.value); setEvPage(1); }}>
              <option value="">Semua Status</option>
              <option value="open">Terbuka</option>
              <option value="handled">Ditangani</option>
            </select>
            <input type="text" className="sa-input" placeholder="Jenis event…" value={evType} onChange={(e) => { setEvType(e.target.value); setEvPage(1); }} />
            <input type="date" className="sa-date" value={evStart} onChange={(e) => { setEvStart(e.target.value); setEvPage(1); }} />
            <span className="sa-sep">—</span>
            <input type="date" className="sa-date" value={evEnd} onChange={(e) => { setEvEnd(e.target.value); setEvPage(1); }} />
            <button className="sa-btn-apply" onClick={fetchEvents}>Filter</button>
          </div>

          {evLoading ? <p className="sa-empty">Memuat…</p> : (
            <>
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead>
                    <tr>
                      <th>#</th><th>Waktu</th><th>Jenis Event</th><th>Tingkat</th>
                      <th>Pengguna</th><th>IP</th><th>Detail</th><th>Status</th><th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.length === 0 && (
                      <tr><td colSpan={9} className="sa-td-center">Belum ada security event.</td></tr>
                    )}
                    {events.map((ev) => (
                      <tr key={ev.id}>
                        <td>{ev.id}</td>
                        <td className="sa-nowrap">{fmtDate(ev.created_at)}</td>
                        <td><code className="sa-code">{ev.event_type}</code></td>
                        <td><SeverityBadge sev={ev.severity} /></td>
                        <td>{ev.user_email || <span className="sa-muted">—</span>}</td>
                        <td className="sa-nowrap">{ev.ip_address || '—'}</td>
                        <td className="sa-detail">{ev.details}</td>
                        <td><StatusBadge st={ev.status} map={statusLabel} colorMap={statusColor} /></td>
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
                <button disabled={evPage <= 1} onClick={() => setEvPage((p) => p - 1)}>‹</button>
                <span>Halaman {evPage} / {evTotalPages || 1}</span>
                <button disabled={evPage >= evTotalPages} onClick={() => setEvPage((p) => p + 1)}>›</button>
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
              <option value="">Semua Status</option>
              <option value="success">Berhasil</option>
              <option value="failed">Gagal</option>
            </select>
            <input type="date" className="sa-date" value={loginStart} onChange={(e) => { setLoginStart(e.target.value); setLoginPage(1); }} />
            <span className="sa-sep">—</span>
            <input type="date" className="sa-date" value={loginEnd} onChange={(e) => { setLoginEnd(e.target.value); setLoginPage(1); }} />
            <button className="sa-btn-apply" onClick={fetchLogin}>Filter</button>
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
                        <td>{l.id}</td>
                        <td className="sa-nowrap">{fmtDate(l.created_at)}</td>
                        <td>{l.user_name || <span className="sa-muted">—</span>}</td>
                        <td>{l.email}</td>
                        <td><span className="sa-role">{l.role}</span></td>
                        <td>
                          <span className="sa-badge" style={{ background: loginStatusColor[l.status] }}>
                            {l.status === 'success' ? 'Berhasil' : 'Gagal'}
                          </span>
                        </td>
                        <td>{l.ip_address || '—'}</td>
                        <td className="sa-detail">{l.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="sa-pagination">
                <button disabled={loginPage <= 1} onClick={() => setLoginPage((p) => p - 1)}>‹</button>
                <span>Halaman {loginPage} / {loginTotalPages || 1}</span>
                <button disabled={loginPage >= loginTotalPages} onClick={() => setLoginPage((p) => p + 1)}>›</button>
              </div>
            </>
          )}
        </section>
      )}

      {/* ══ SECURITY CHECKLIST ══ */}
      {activeTab === 'checklist' && (
        <section className="sa-section">
          <p className="sa-check-intro">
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
            </div>
          )}
        </section>
      )}
    </div>
  );
}
