import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import './AdminSecurityAudit.css';

const COLOR = {
  critical: '#e04c4c',
  high: '#ff6b35',
  medium: '#f5a524',
  low: '#4c9be0',
  ok: '#3fb950',
  neutral: '#a0a1b2',
};

const threatColor = {
  low: COLOR.low,
  info: COLOR.low,
  medium: COLOR.medium,
  warning: COLOR.medium,
  high: COLOR.high,
  critical: COLOR.critical,
};

const threatLabel = {
  low: 'Low (Informasi)',
  info: 'Low (Informasi)',
  medium: 'Medium (Perlu Diperhatikan)',
  warning: 'Medium (Perlu Diperhatikan)',
  high: 'High (Ancaman Serius)',
  critical: 'Critical (Ancaman Kritis)',
};

const eventStatusColor = {
  Success: COLOR.ok,
  Failed: COLOR.medium,
  Blocked: COLOR.critical,
  Suspicious: COLOR.high,
};

const handleStatusColor = { open: COLOR.medium, handled: COLOR.ok };
const handleStatusLabel = { open: 'Terbuka', handled: 'Ditangani' };
const loginStatusColor = { success: COLOR.ok, failed: COLOR.critical };

const fmt = (n) => Number(n || 0).toLocaleString('id-ID');
const fmtDate = (s) => (s ? new Date(s).toLocaleString('id-ID') : '—');

function Badge({ color, children }) {
  return (
    <span className="sa-badge" style={{ '--c': color || COLOR.neutral }}>
      {children}
    </span>
  );
}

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
}

export default function AdminSecurityAudit() {
  const [activeTab, setActiveTab] = useState('events');
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [overview, setOverview] = useState({});
  const [topSuspiciousIps, setTopSuspiciousIps] = useState([]);
  const [recentThreats, setRecentThreats] = useState([]);

  const [events, setEvents] = useState([]);
  const [evTotal, setEvTotal] = useState(0);
  const [evPage, setEvPage] = useState(1);
  const [evSummary, setEvSummary] = useState({});
  const [evThreat, setEvThreat] = useState('');
  const [evEventStatus, setEvEventStatus] = useState('');
  const [evStatus, setEvStatus] = useState('');
  const [evType, setEvType] = useState('');
  const [evStart, setEvStart] = useState('');
  const [evEnd, setEvEnd] = useState('');
  const [evLoading, setEvLoading] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [alerts, setAlerts] = useState([]);
  const [blockedIps, setBlockedIps] = useState([]);
  const [alertsLoading, setAlertsLoading] = useState(false);

  const [loginLogs, setLoginLogs] = useState([]);
  const [loginTotal, setLoginTotal] = useState(0);
  const [loginPage, setLoginPage] = useState(1);
  const [loginStatus, setLoginStatus] = useState('');
  const [loginStart, setLoginStart] = useState('');
  const [loginEnd, setLoginEnd] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [checklist, setChecklist] = useState([]);
  const [checkLoading, setCheckLoading] = useState(false);

  const [error, setError] = useState('');

  const fetchOverview = useCallback(() => {
    api.securityAudit('?section=overview')
      .then((d) => {
        setOverview(d.overview || {});
        setTopSuspiciousIps(d.top_suspicious_ips || []);
        setRecentThreats(d.recent_threats || []);
        setError('');
      })
      .catch((e) => setError(e.message));
  }, []);

  const fetchEvents = useCallback(() => {
    setEvLoading(true);
    const params = new URLSearchParams({ section: 'events', page: evPage });
    if (evThreat) params.set('threat_level', evThreat);
    if (evEventStatus) params.set('event_status', evEventStatus);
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
  }, [evPage, evThreat, evEventStatus, evStatus, evType, evStart, evEnd]);

  const fetchAlerts = useCallback(() => {
    setAlertsLoading(true);
    api.securityAudit('?section=alerts')
      .then((d) => {
        setAlerts(d.alerts || []);
        setBlockedIps(d.blocked_ips || []);
        setError('');
      })
      .catch((e) => setError(e.message))
      .finally(() => setAlertsLoading(false));
  }, []);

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

  const fetchChecklist = useCallback(() => {
    setCheckLoading(true);
    api.securityAudit('?section=checklist')
      .then((d) => { setChecklist(d.checklist || []); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setCheckLoading(false));
  }, []);

  const refreshActive = useCallback(() => {
    fetchOverview();
    if (activeTab === 'events') fetchEvents();
    if (activeTab === 'threats') fetchAlerts();
    if (activeTab === 'login') fetchLogin();
    if (activeTab === 'checklist') fetchChecklist();
  }, [activeTab, fetchOverview, fetchEvents, fetchAlerts, fetchLogin, fetchChecklist]);

  useEffect(() => {
    refreshActive();
  }, [refreshActive]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(refreshActive, 10000);
    return () => clearInterval(timer);
  }, [autoRefresh, refreshActive]);

  const handleEvent = async (id) => {
    if (!window.confirm('Tandai kejadian ini sebagai sudah ditangani?')) return;
    try {
      await api.securityAuditPost({ id, action: 'handle' });
      fetchEvents();
      fetchOverview();
    } catch (e) {
      alert(e.message || 'Gagal menandai.');
    }
  };

  const handleResolveAlert = async (id) => {
    try {
      await api.securityAuditPost({ id, action: 'resolve_alert' });
      fetchAlerts();
      fetchOverview();
    } catch (e) {
      alert(e.message || 'Gagal menyelesaikan alert.');
    }
  };

  const handleUnblockIp = async (id) => {
    if (!window.confirm('Buka blokir IP ini sekarang?')) return;
    try {
      await api.securityAuditPost({ id, action: 'unblock_ip' });
      fetchAlerts();
      fetchOverview();
    } catch (e) {
      alert(e.message || 'Gagal membuka blokir IP.');
    }
  };

  const evTotalPages = Math.ceil(evTotal / 20);
  const loginTotalPages = Math.ceil(loginTotal / 20);

  const critical7d = Number(evSummary.critical_count || overview.critical_alerts || 0);
  const high7d = Number(evSummary.high_count || 0);
  const medium7d = Number(evSummary.medium_count || 0);
  const secStatus = critical7d > 0 ? 'critical' : high7d > 0 || medium7d > 5 ? 'warning' : 'normal';
  const secStatusLabel = { normal: 'Normal', warning: 'Peringatan', critical: 'Kritis' };
  const secStatusColor = { normal: COLOR.ok, warning: COLOR.medium, critical: COLOR.critical };

  const stats = [
    { label: 'Total Security Events', sub: 'semua log', value: overview.total_events, color: COLOR.low },
    { label: 'Successful Login', sub: 'riwayat login', value: overview.total_successful_logins, color: COLOR.ok },
    { label: 'Failed Login', sub: 'gagal masuk', value: overview.total_failed_logins, color: COLOR.medium },
    { label: 'Suspicious Activities', sub: 'medium - critical', value: overview.total_suspicious, color: COLOR.high },
    { label: 'Blocked Attempts', sub: 'diblokir sistem', value: overview.total_blocked, color: COLOR.critical },
    { label: 'Critical Alerts', sub: `${overview.open_alerts || 0} alert terbuka`, value: overview.critical_alerts, color: COLOR.critical },
  ];

  const tabs = [
    ['events', 'Security Events'],
    ['threats', `Threat Detection (${overview.open_alerts || 0})`],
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
          <p className="sa-subtitle">Pusat pemantauan autentikasi, deteksi ancaman, dan log keamanan EsportWiki.</p>
        </div>
        <div className="sa-header-actions">
          <button
            type="button"
            className={`sa-live-btn ${autoRefresh ? 'active' : ''}`}
            onClick={() => setAutoRefresh((v) => !v)}
          >
            <span className="sa-live-dot" />
            {autoRefresh ? 'Live Polling (10s)' : 'Polling Dijeda'}
          </button>
          <button type="button" className="sa-btn-apply" onClick={refreshActive}>
            Refresh
          </button>
          <div className="sa-status" style={{ '--c': secStatusColor[secStatus] }}>
            <span className="sa-status__dot" />
            <span className="sa-status__text">{secStatusLabel[secStatus]}</span>
            <span className="sa-status__sub">{evSummary.total || 0} event · 7 hari</span>
          </div>
        </div>
      </header>

      {error && <div className="sa-error">{error}</div>}

      <div className="sa-stats sa-stats--six">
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
        ))}
      </div>

      {activeTab === 'events' && (
        <section className="sa-section">
          <div className="sa-filter-bar">
            <select className="sa-select" value={evThreat} onChange={(e) => { setEvThreat(e.target.value); setEvPage(1); }}>
              <option value="">Semua severity</option>
              <option value="low">Low (Informasi)</option>
              <option value="medium">Medium (Perlu Diperhatikan)</option>
              <option value="high">High (Ancaman Serius)</option>
              <option value="critical">Critical (Ancaman Kritis)</option>
            </select>
            <select className="sa-select" value={evEventStatus} onChange={(e) => { setEvEventStatus(e.target.value); setEvPage(1); }}>
              <option value="">Semua status event</option>
              <option value="Success">Success</option>
              <option value="Failed">Failed</option>
              <option value="Blocked">Blocked</option>
              <option value="Suspicious">Suspicious</option>
            </select>
            <select className="sa-select" value={evStatus} onChange={(e) => { setEvStatus(e.target.value); setEvPage(1); }}>
              <option value="">Semua penanganan</option>
              <option value="open">Terbuka</option>
              <option value="handled">Ditangani</option>
            </select>
            <input type="text" className="sa-input" placeholder="Jenis event..." value={evType} onChange={(e) => { setEvType(e.target.value); setEvPage(1); }} />
            <input type="date" className="sa-date" value={evStart} onChange={(e) => { setEvStart(e.target.value); setEvPage(1); }} />
            <span className="sa-sep">-</span>
            <input type="date" className="sa-date" value={evEnd} onChange={(e) => { setEvEnd(e.target.value); setEvPage(1); }} />
            <button className="sa-btn-apply" onClick={fetchEvents}>Terapkan</button>
          </div>

          {evLoading ? <p className="sa-empty">Memuat...</p> : (
            <>
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead>
                    <tr>
                      <th>Waktu</th><th>Username</th><th>IP Address</th><th>Event Type</th>
                      <th>Description</th><th>Severity</th><th>Status</th><th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.length === 0 && (
                      <tr><td colSpan={8} className="sa-td-center">Belum ada security event.</td></tr>
                    )}
                    {events.map((ev) => {
                      const lvl = ev.threat_level || ev.severity || 'low';
                      const evStat = ev.event_status || 'Success';
                      return (
                        <tr key={ev.id}>
                          <td className="sa-nowrap">{fmtDate(ev.created_at)}</td>
                          <td>{ev.username || ev.user_email || <span className="sa-muted">Anonim</span>}</td>
                          <td className="sa-nowrap">{ev.ip_address || '—'}</td>
                          <td><code className="sa-code">{ev.event_type}</code></td>
                          <td className="sa-detail">{ev.details}</td>
                          <td><Badge color={threatColor[lvl]}>{threatLabel[lvl] || lvl}</Badge></td>
                          <td><Badge color={eventStatusColor[evStat]}>{evStat}</Badge></td>
                          <td className="sa-nowrap">
                            <button className="sa-btn-detail" onClick={() => setSelectedEvent(ev)}>Detail</button>
                            {ev.status === 'open' && (
                              <button className="sa-btn-handle" onClick={() => handleEvent(ev.id)}>Tangani</button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="sa-pagination">
                <button disabled={evPage <= 1} onClick={() => setEvPage((p) => p - 1)} aria-label="Sebelumnya">‹</button>
                <span>Halaman {evPage} / {evTotalPages || 1}</span>
                <button disabled={evPage >= evTotalPages} onClick={() => setEvPage((p) => p + 1)} aria-label="Berikutnya">›</button>
              </div>
            </>
          )}
        </section>
      )}

      {activeTab === 'threats' && (
        <section className="sa-section sa-threats-grid">
          <div className="sa-panel">
            <h2 className="sa-panel-title">Security Alerts Aktif &amp; Riwayat Peringatan</h2>
            {alertsLoading ? <p className="sa-empty">Memuat...</p> : alerts.length === 0 ? (
              <p className="sa-empty">Tidak ada security alert yang tercatat.</p>
            ) : (
              <div className="sa-alert-list">
                {alerts.map((al) => (
                  <div key={al.id} className="sa-alert-card" style={{ '--c': threatColor[al.threat_level] }}>
                    <div className="sa-alert-head">
                      <Badge color={threatColor[al.threat_level]}>{threatLabel[al.threat_level] || al.threat_level}</Badge>
                      <span className="sa-alert-time">{fmtDate(al.created_at)}</span>
                      <span className={`sa-alert-state ${al.status}`}>{al.status === 'open' ? 'Aktif' : 'Selesai'}</span>
                    </div>
                    <h3 className="sa-alert-title">{al.title}</h3>
                    <p className="sa-alert-desc">{al.description}</p>
                    <div className="sa-alert-meta">
                      <span>IP: <code>{al.ip_address || '—'}</code></span>
                      {al.username && <span>Akun: <strong>{al.username}</strong></span>}
                      {al.status === 'open' && (
                        <button className="sa-btn-handle" onClick={() => handleResolveAlert(al.id)}>Tandai Selesai</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sa-panel">
            <h2 className="sa-panel-title">IP Address Mencurigakan &amp; Terblokir</h2>
            <div className="sa-table-wrap">
              <table className="sa-table">
                <thead>
                  <tr><th>IP Address</th><th>Total Ancaman</th><th>Blocked</th><th>Suspicious/Failed</th><th>Terakhir Terlihat</th></tr>
                </thead>
                <tbody>
                  {topSuspiciousIps.length === 0 && (
                    <tr><td colSpan={5} className="sa-td-center">Belum ada IP mencurigakan.</td></tr>
                  )}
                  {topSuspiciousIps.map((row) => (
                    <tr key={row.ip_address}>
                      <td><code className="sa-code">{row.ip_address}</code></td>
                      <td>{fmt(row.total_attempts)}</td>
                      <td>{fmt(row.blocked_count)}</td>
                      <td>{fmt(row.suspicious_count)}</td>
                      <td className="sa-nowrap">{fmtDate(row.last_seen)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="sa-panel-subtitle">Daftar Pemblokiran Sementara (Brute Force)</h3>
            <div className="sa-table-wrap">
              <table className="sa-table">
                <thead>
                  <tr><th>IP</th><th>Alasan</th><th>Gagal</th><th>Hingga</th><th>Status</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {blockedIps.length === 0 && (
                    <tr><td colSpan={6} className="sa-td-center">Tidak ada IP terblokir.</td></tr>
                  )}
                  {blockedIps.map((b) => (
                    <tr key={b.id}>
                      <td><code className="sa-code">{b.ip_address}</code></td>
                      <td className="sa-detail">{b.reason}</td>
                      <td>{b.failed_attempts}</td>
                      <td className="sa-nowrap">{fmtDate(b.blocked_until)}</td>
                      <td>
                        <Badge color={Number(b.is_active) === 1 ? COLOR.critical : COLOR.neutral}>
                          {Number(b.is_active) === 1 ? 'Aktif' : 'Kedaluwarsa'}
                        </Badge>
                      </td>
                      <td>
                        {Number(b.is_active) === 1 && (
                          <button className="sa-btn-handle" onClick={() => handleUnblockIp(b.id)}>Buka Blokir</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="sa-panel-subtitle">Riwayat Ancaman Terbaru</h3>
            <div className="sa-table-wrap">
              <table className="sa-table">
                <thead>
                  <tr><th>Waktu</th><th>Event</th><th>Severity</th><th>IP</th><th>Detail</th></tr>
                </thead>
                <tbody>
                  {recentThreats.length === 0 && (
                    <tr><td colSpan={5} className="sa-td-center">Belum ada ancaman tercatat.</td></tr>
                  )}
                  {recentThreats.map((t) => (
                    <tr key={t.id}>
                      <td className="sa-nowrap">{fmtDate(t.created_at)}</td>
                      <td><code className="sa-code">{t.event_type}</code></td>
                      <td><Badge color={threatColor[t.threat_level]}>{t.threat_level}</Badge></td>
                      <td className="sa-nowrap">{t.ip_address || '—'}</td>
                      <td className="sa-detail">{t.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'login' && (
        <section className="sa-section">
          <div className="sa-filter-bar">
            <select className="sa-select" value={loginStatus} onChange={(e) => { setLoginStatus(e.target.value); setLoginPage(1); }}>
              <option value="">Semua status</option>
              <option value="success">Berhasil</option>
              <option value="failed">Gagal</option>
            </select>
            <input type="date" className="sa-date" value={loginStart} onChange={(e) => { setLoginStart(e.target.value); setLoginPage(1); }} />
            <span className="sa-sep">-</span>
            <input type="date" className="sa-date" value={loginEnd} onChange={(e) => { setLoginEnd(e.target.value); setLoginPage(1); }} />
            <button className="sa-btn-apply" onClick={fetchLogin}>Terapkan</button>
          </div>

          {loginLoading ? <p className="sa-empty">Memuat...</p> : (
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
                        <td className="sa-muted">{l.id}</td>
                        <td className="sa-nowrap">{fmtDate(l.created_at)}</td>
                        <td>{l.user_name || <span className="sa-muted">—</span>}</td>
                        <td>{l.email}</td>
                        <td><span className="sa-role">{l.role}</span></td>
                        <td>
                          <Badge color={loginStatusColor[l.status]}>
                            {l.status === 'success' ? 'Berhasil' : 'Gagal'}
                          </Badge>
                        </td>
                        <td className="sa-nowrap">{l.ip_address || '—'}</td>
                        <td className="sa-detail">{l.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="sa-pagination">
                <button disabled={loginPage <= 1} onClick={() => setLoginPage((p) => p - 1)} aria-label="Sebelumnya">‹</button>
                <span>Halaman {loginPage} / {loginTotalPages || 1}</span>
                <button disabled={loginPage >= loginTotalPages} onClick={() => setLoginPage((p) => p + 1)} aria-label="Berikutnya">›</button>
              </div>
            </>
          )}
        </section>
      )}

      {activeTab === 'checklist' && (
        <section className="sa-section">
          <p className="sa-check-intro">
            Hasil pemeriksaan implementasi kode aktual, bukan penilaian otomatis.
          </p>
          {checkLoading ? <p className="sa-empty">Memuat...</p> : (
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
            </div>
          )}
        </section>
      )}

      {selectedEvent && (
        <div className="sa-modal-backdrop" onClick={() => setSelectedEvent(null)}>
          <div className="sa-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sa-modal-head">
              <h3>Detail Security Event #{selectedEvent.id}</h3>
              <button className="sa-modal-close" onClick={() => setSelectedEvent(null)} aria-label="Tutup">×</button>
            </div>
            <dl className="sa-modal-grid">
              <dt>Event Type</dt><dd><code className="sa-code">{selectedEvent.event_type}</code></dd>
              <dt>Timestamp</dt><dd>{fmtDate(selectedEvent.created_at)}</dd>
              <dt>Username / Email</dt><dd>{selectedEvent.username || selectedEvent.user_email || 'Anonim'}</dd>
              <dt>IP Address</dt><dd>{selectedEvent.ip_address || '—'}</dd>
              <dt>Endpoint</dt><dd><code className="sa-code">{selectedEvent.endpoint || '—'}</code></dd>
              <dt>Severity</dt><dd><Badge color={threatColor[selectedEvent.threat_level || selectedEvent.severity]}>{threatLabel[selectedEvent.threat_level || selectedEvent.severity]}</Badge></dd>
              <dt>Status</dt><dd><Badge color={eventStatusColor[selectedEvent.event_status]}>{selectedEvent.event_status || 'Success'}</Badge></dd>
              <dt>Penanganan</dt><dd>{handleStatusLabel[selectedEvent.status] || selectedEvent.status}{selectedEvent.handled_by_name ? ` (oleh ${selectedEvent.handled_by_name})` : ''}</dd>
              <dt>User Agent</dt><dd className="sa-detail">{selectedEvent.user_agent || '—'}</dd>
              <dt>Deskripsi</dt><dd className="sa-detail">{selectedEvent.details}</dd>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
