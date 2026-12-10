import React, { useEffect, useState, useCallback } from 'react';
import styles from './AdminDashboard.module.css';
import { useAuth } from '../AuthContext';
import { api } from '../api';
import { notifyArticlesUpdated } from '../utils/articleSync';
import AdminTopNav from '../components/AdminTopNav';
import PendingApproval from './PendingApproval';
import ActivityLog from './ActivityLog';
import AdminArticlesList from './AdminArticlesList';
import AdminAnalytics from './AdminAnalytics';
import AdminSecurityAudit from './AdminSecurityAudit';
import { useLocation, useNavigate } from 'react-router-dom';
import AddArticleForm from '../components/AddArticleForm';
import AdminSidebar from '../components/AdminSidebar';
import RightInfoPanel from '../components/RightInfoPanel';

export default function AdminDashboard() {
  const { user } = useAuth();
  if (!user) return <p>Memuat user…</p>;
  if (user.role !== 'admin') return <p>Anda bukan admin.</p>;

  const [msg, setMsg] = useState('');
  const [allArticles, setAllArticles] = useState([]);
  const [counts, setCounts] = useState({ total: 0, published: 0, draft: 0, pending: 0, rejected: 0 });
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [featuredIdx, setFeaturedIdx] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  const fetchAdmin = useCallback(async () => {
    try {
      const [adminRes, articlesRes, logRes] = await Promise.all([
        api.adminArea(),
        api.adminArticles(),
        api.activityLog(),
      ]);
      setMsg(adminRes.message || '');
      const list = Array.isArray(articlesRes.articles) ? articlesRes.articles : [];
      setAllArticles(list);
      if (articlesRes.counts) {
        setCounts(articlesRes.counts);
      } else {
        setCounts({
          total: list.length,
          published: list.filter((a) => a.status === 'published').length,
          draft: list.filter((a) => a.status === 'draft').length,
          pending: list.filter((a) => a.status === 'pending').length,
          rejected: list.filter((a) => a.status === 'rejected').length,
        });
      }
      setLogs(Array.isArray(logRes.logs) ? logRes.logs : []);
    } catch (e) {
      setMsg(e.message || 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdmin();
  }, [fetchAdmin, location.pathname]);

  const publishedList = allArticles.filter((a) => a.status === 'published');
  const nextFeatured = () => {
    if (publishedList.length === 0) return;
    setFeaturedIdx((i) => (i + 1) % publishedList.length);
  };
  const prevFeatured = () => {
    if (publishedList.length === 0) return;
    setFeaturedIdx((i) => (i - 1 + publishedList.length) % publishedList.length);
  };

  const handleQuickPublish = async (article) => {
    if (!window.confirm(`Publikasikan "${article.title}" sekarang?`)) return;
    try {
      await api.publishArticle(article.id);
      notifyArticlesUpdated();
      fetchAdmin();
    } catch (e) {
      alert(e.message || 'Gagal memublikasikan.');
    }
  };

  const handleQuickDelete = async (article) => {
    if (!window.confirm(`Hapus permanen artikel "${article.title}"?`)) return;
    try {
      await api.deleteArticle({ id: article.id, article_id: article.id });
      notifyArticlesUpdated();
      fetchAdmin();
    } catch (e) {
      alert(e.message || 'Gagal menghapus artikel.');
    }
  };

  if (loading) return <p>Memuat…</p>;

  const safeLogs = Array.isArray(logs) ? logs : [];
  const safeFeatured = publishedList[featuredIdx] || publishedList[0];

  const isCreateOrEdit =
    location.pathname === '/admin/create' || location.pathname.startsWith('/admin/edit/');

  return (
    <div className={styles.container}>
      <AdminTopNav onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
      <div className={styles.mainLayout}>
        <AdminSidebar open={sidebarOpen} setOpen={setSidebarOpen} />
        <main className={styles.content}>
          {isCreateOrEdit ? (
            <AddArticleForm />
          ) : location.pathname === '/admin/drafts' ? (
            <AdminArticlesList status="draft" />
          ) : location.pathname === '/admin/published' ? (
            <AdminArticlesList status="published" />
          ) : location.pathname === '/admin/pending' ? (
            <PendingApproval />
          ) : location.pathname === '/admin/logs' ? (
            <ActivityLog />
          ) : location.pathname === '/admin/analytics' ? (
            <AdminAnalytics />
          ) : location.pathname === '/admin/security' ? (
            <AdminSecurityAudit />
          ) : (
            <>
              {/* Dashboard Overview */}
              <section className={styles.overview}>
                <h2>Selamat datang, {user.name}</h2>
                <p>{msg}</p>
                <div className={styles.statsGrid}>
                  <div className={`${styles.statCard} ${styles.total}`}>
                    <span className={styles.label}>Total Artikel</span>
                    <span className={styles.number}>{counts.total}</span>
                  </div>
                  <div className={`${styles.statCard} ${styles.published}`}>
                    <span className={styles.label}>Artikel Diterbitkan</span>
                    <span className={styles.number}>{counts.published}</span>
                  </div>
                  <div className={`${styles.statCard} ${styles.draft}`}>
                    <span className={styles.label}>Draft Artikel</span>
                    <span className={styles.number}>{counts.draft}</span>
                  </div>
                  <div className={`${styles.statCard} ${styles.pending}`}>
                    <span className={styles.label}>Menunggu Persetujuan</span>
                    <span className={styles.number}>{counts.pending}</span>
                  </div>
                </div>
              </section>

              {/* Featured News */}
              {publishedList.length > 0 && safeFeatured && (
                <section className={styles.featuredNews}>
                  <h3>Berita Unggulan</h3>
                  <div className={styles.carousel}>
                    <button
                      type="button"
                      onClick={prevFeatured}
                      className={styles.carouselBtn}
                      aria-label="Berita sebelumnya"
                      title="Berita sebelumnya"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="15 18 9 12 15 6" />
                      </svg>
                    </button>
                    <div className={styles.featuredItem}>
                      {safeFeatured.thumbnail && (
                        <img src={safeFeatured.thumbnail} alt={safeFeatured.title} className={styles.featuredImg} />
                      )}
                      <div className={styles.featuredInfo}>
                        <span className={styles.category}>{safeFeatured.game}</span>
                        <h4>{safeFeatured.title}</h4>
                        <p>{safeFeatured.summary}</p>
                        <small>{new Date(safeFeatured.published_at || safeFeatured.created_at).toLocaleDateString('id-ID')}</small>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={nextFeatured}
                      className={styles.carouselBtn}
                      aria-label="Berita berikutnya"
                      title="Berita berikutnya"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </button>
                  </div>
                  <div className={styles.supportingGrid}>
                    {publishedList.filter((a) => a.id !== safeFeatured.id).slice(0, 3).map((a) => (
                      <div key={a.id} className={styles.supportCard}>
                        {a.thumbnail && <img src={a.thumbnail} alt={a.title} className={styles.supportImg} />}
                        <div className={styles.supportInfo}>
                          <span className={styles.category}>{a.game}</span>
                          <h5>{a.title}</h5>
                          <small>{new Date(a.published_at || a.created_at).toLocaleDateString('id-ID')}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Content Management Table */}
              <section className={styles.contentTable}>
                <h3>Manajemen Konten Terbaru</h3>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Judul</th>
                      <th>Penulis</th>
                      <th>Kategori</th>
                      <th>Tanggal</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allArticles.slice(0, 10).map((a) => (
                      <tr key={a.id}>
                        <td>{a.title}</td>
                        <td>{a.author}</td>
                        <td>{a.game}</td>
                        <td>{new Date(a.published_at || a.created_at).toLocaleDateString('id-ID')}</td>
                        <td>
                          {a.status === 'published'
                            ? 'Terbit'
                            : a.status === 'draft'
                            ? 'Draft'
                            : a.status === 'pending'
                            ? 'Pending'
                            : 'Ditolak'}
                        </td>
                        <td>
                          {a.status === 'published' ? (
                            <button
                              className={styles.actionBtn}
                              onClick={() => navigate(`/article/${a.slug || a.id}`)}
                            >
                              Lihat
                            </button>
                          ) : (
                            <button
                              className={styles.actionBtn}
                              onClick={() => handleQuickPublish(a)}
                            >
                              Publikasikan
                            </button>
                          )}
                          <button
                            className={styles.actionBtn}
                            onClick={() => navigate(`/admin/edit/${a.id}`)}
                          >
                            Ubah
                          </button>
                          <button
                            className={styles.actionBtn}
                            onClick={() => handleQuickDelete(a)}
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                    {allArticles.length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8' }}>
                          Belum ada artikel di database.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </section>

              {/* Recent Activity Timeline */}
              <section className={styles.activityTimeline}>
                <h3>Aktivitas Terbaru</h3>
                <ul className={styles.timeline}>
                  {safeLogs.slice(0, 10).map((l) => (
                    <li key={l.id} className={styles.timelineItem}>
                      [{new Date(l.created_at).toLocaleString('id-ID')}] {l.user_name || l.user}: {l.action}
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </main>
        <RightInfoPanel approved={publishedList} className={styles.rightPanel} />
      </div>
    </div>
  );
}
