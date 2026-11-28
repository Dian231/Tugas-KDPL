import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function VisitorDashboard() {
  const { user } = useAuth();
  const [drafts, setDrafts] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.userArticles();
      setDrafts(res.drafts || []);
      setSubmissions(res.submissions || []);
      setNotifications(res.notifications || []);
      setError('');
    } catch (e) {
      setError(e.message || 'Gagal memuat data kontribusi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSendDraftForApproval = async (draft) => {
    if (!window.confirm(`Kirim draft "${draft.title}" ke Admin untuk persetujuan?`)) return;
    setFeedback('');
    try {
      const res = await api.userSubmitArticle({
        draft_id: draft.id,
        title: draft.title,
        category_id: draft.category_id,
        game: draft.game,
        thumbnail: draft.thumbnail || '',
        summary: draft.summary || '',
        content: draft.content || draft.summary || '',
        status: 'pending',
      });
      setFeedback(res.message || 'Draft berhasil dikirim untuk persetujuan admin.');
      loadData();
    } catch (e) {
      setError(e.message || 'Gagal mengirim draft.');
    }
  };

  const statusBadge = (status) => {
    if (status === 'approved') return { label: 'Disetujui & Terbit', bg: 'rgba(16,185,129,0.16)', color: '#34d399' };
    if (status === 'rejected') return { label: 'Ditolak', bg: 'rgba(239,68,68,0.16)', color: '#f87171' };
    if (status === 'revision') return { label: 'Perlu Revisi', bg: 'rgba(245,158,11,0.16)', color: '#fbbf24' };
    return { label: 'Menunggu Persetujuan', bg: 'rgba(56,189,248,0.16)', color: '#38bdf8' };
  };

  return (
    <section className="wrap" style={{ maxWidth: '1040px', margin: '1.75rem auto 3rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ margin: '0 0 0.35rem 0' }}>Halo, {user?.name}</h1>
          <p className="lead" style={{ margin: 0 }}>
            Dashboard Kontributor EsportWiki — kelola draft, ajukan artikel baru, revisi, dan pantau persetujuan Admin.
          </p>
        </div>
        <Link
          to="/kontribusi/buat"
          style={{
            background: '#ff6600',
            color: '#fff',
            padding: '0.65rem 1.2rem',
            borderRadius: '8px',
            textDecoration: 'none',
            fontWeight: 700,
          }}
        >
          + Buat Artikel Baru
        </Link>
      </div>

      {error && <p className="error" style={{ marginBottom: '1rem' }}>{error}</p>}
      {feedback && (
        <div style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid #10b981', color: '#6ee7b7', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem' }}>
          {feedback}
        </div>
      )}

      {loading ? (
        <p className="state">Memuat riwayat kontribusi…</p>
      ) : (
        <>
          {/* Notifikasi Persetujuan / Penolakan / Revisi */}
          {notifications.length > 0 && (
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>🔔 Notifikasi Moderasi Admin</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.75rem' }}>
                {notifications.slice(0, 5).map((n) => {
                  const badge = statusBadge(n.status);
                  return (
                    <div
                      key={n.id}
                      style={{
                        background: '#1b1c2e',
                        border: '1px solid #2e2f44',
                        borderRadius: '8px',
                        padding: '0.75rem 1rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong>{n.title}</strong>
                        <span style={{ background: badge.bg, color: badge.color, padding: '0.18rem 0.6rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700 }}>
                          {badge.label}
                        </span>
                      </div>
                      {n.rejection_reason && (
                        <p style={{ margin: '0.4rem 0 0 0', fontSize: '0.86rem', color: '#fca5a5' }}>
                          Alasan Penolakan: {n.rejection_reason}
                        </p>
                      )}
                      {n.revision_note && (
                        <p style={{ margin: '0.4rem 0 0 0', fontSize: '0.86rem', color: '#fde68a' }}>
                          Catatan Revisi Admin: {n.revision_note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Draft Saya */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.2rem' }}>📝 Draft Saya ({drafts.length})</h2>
            {drafts.length === 0 ? (
              <p style={{ color: '#a0a1b2', margin: '0.5rem 0 0 0' }}>Belum ada draft tersimpan.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.75rem' }}>
                {drafts.map((d) => (
                  <div
                    key={d.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '1rem',
                      flexWrap: 'wrap',
                      background: '#1b1c2e',
                      padding: '0.85rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid #2e2f44',
                    }}
                  >
                    <div>
                      <span className="tag">{d.game}</span>
                      <div style={{ fontWeight: 700, fontSize: '1rem', marginTop: '0.2rem' }}>{d.title}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <Link
                        to={`/kontribusi/buat?draft=${d.id}`}
                        style={{
                          background: '#2c2d3a',
                          border: '1px solid #3f4156',
                          color: '#e0e0e6',
                          padding: '0.4rem 0.8rem',
                          borderRadius: '6px',
                          textDecoration: 'none',
                          fontSize: '0.84rem',
                        }}
                      >
                        Edit Draft
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleSendDraftForApproval(d)}
                        style={{
                          background: '#ff6600',
                          border: 'none',
                          color: '#fff',
                          padding: '0.4rem 0.85rem',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                        }}
                      >
                        Kirim ke Admin
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Riwayat Kontribusi & Status Pengajuan */}
          <div className="card">
            <h2 style={{ marginTop: 0, fontSize: '1.2rem' }}>📜 Riwayat Kontribusi & Status Pengajuan ({submissions.length})</h2>
            {submissions.length === 0 ? (
              <p style={{ color: '#a0a1b2', margin: '0.5rem 0 0 0' }}>
                Belum ada pengajuan artikel atau usulan revisi. Klik <strong>Buat Artikel Baru</strong> atau tombol <strong>Edit</strong> pada artikel di Beranda.
              </p>
            ) : (
              <div style={{ overflowX: 'auto', marginTop: '0.75rem' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #2e2f44', color: '#a0a1b2', textAlign: 'left' }}>
                      <th style={{ padding: '0.65rem' }}>Judul</th>
                      <th style={{ padding: '0.65rem' }}>Jenis</th>
                      <th style={{ padding: '0.65rem' }}>Kategori</th>
                      <th style={{ padding: '0.65rem' }}>Tanggal</th>
                      <th style={{ padding: '0.65rem' }}>Status</th>
                      <th style={{ padding: '0.65rem' }}>Catatan Admin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((s) => {
                      const badge = statusBadge(s.status);
                      return (
                        <tr key={s.id} style={{ borderBottom: '1px solid #2e2f44' }}>
                          <td style={{ padding: '0.75rem 0.65rem', fontWeight: 600 }}>
                            {s.published_slug && s.status === 'approved' ? (
                              <Link to={`/article/${s.published_slug}`}>{s.title}</Link>
                            ) : (
                              s.title
                            )}
                          </td>
                          <td style={{ padding: '0.75rem 0.65rem' }}>
                            {s.article_id ? 'Revisi Artikel' : 'Artikel Baru'}
                          </td>
                          <td style={{ padding: '0.75rem 0.65rem' }}>{s.game}</td>
                          <td style={{ padding: '0.75rem 0.65rem' }}>
                            {new Date(s.created_at).toLocaleDateString('id-ID')}
                          </td>
                          <td style={{ padding: '0.75rem 0.65rem' }}>
                            <span style={{ background: badge.bg, color: badge.color, padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                              {badge.label}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem 0.65rem', color: '#cbd5e1' }}>
                            {s.rejection_reason || s.revision_note || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
