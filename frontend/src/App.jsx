import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { api } from './api';
import ProtectedRoute from './ProtectedRoute';
import Home from './pages/Home';
import ArticleDetail from './pages/ArticleDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import AdminAnalytics from './pages/AdminAnalytics';
import AdminSecurityAudit from './pages/AdminSecurityAudit';
import VisitorDashboard from './pages/VisitorDashboard';
import UserContributeForm from './pages/UserContributeForm';

// Global Navbar component (used for non-admin pages)
import Navbar from './components/Navbar';

function App() {
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith('/admin');

  // Track page visits automatically for analytics
  useEffect(() => {
    const getPageTitle = (path) => {
      if (path === '/') return 'Beranda';
      if (path.startsWith('/article/')) return 'Detail Artikel';
      if (path === '/admin') return 'Dashboard Admin';
      if (path === '/admin/logs') return 'Log Aktivitas & Analitik';
      if (path === '/admin/pending') return 'Menunggu Persetujuan';
      if (path === '/admin/create') return 'Tambah Artikel';
      if (path.startsWith('/admin/edit/')) return 'Edit Artikel';
      if (path === '/admin/drafts') return 'Draft Artikel';
      if (path === '/admin/published') return 'Artikel Diterbitkan';
      if (path.startsWith('/admin')) return 'Portal Admin';
      if (path === '/login') return 'Login Pengunjung';
      if (path === '/admin/login') return 'Login Administrator';
      if (path === '/register') return 'Pendaftaran Akun';
      if (path === '/akun') return 'Dashboard Penulis';
      if (path.startsWith('/kontribusi/')) return 'Kontribusi Artikel';
      return path;
    };

    api.recordVisit({
      page_url: location.pathname,
      page_title: getPageTitle(location.pathname)
    }).catch(() => {});
  }, [location.pathname]);

  return (
    <>
      {!isAdminPath && <Navbar />}
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/article/:slug" element={<ArticleDetail />} />
          <Route path="/login" element={<Login portal="visitor" />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin/login" element={<Login portal="admin" />} />

          {/* User Contribution Routes (wajib login role visitor) */}
          <Route path="/akun" element={<ProtectedRoute role="visitor"><VisitorDashboard /></ProtectedRoute>} />
          <Route path="/kontribusi/buat" element={<ProtectedRoute role="visitor"><UserContributeForm /></ProtectedRoute>} />
          <Route path="/kontribusi/edit/:slug" element={<ProtectedRoute role="visitor"><UserContributeForm /></ProtectedRoute>} />

          {/* Admin routes (wajib login role admin) */}
          <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/create" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/edit/:id" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/drafts" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/pending" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/published" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/logs" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/security" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />

          <Route path="*" element={<p className="state">Halaman tidak ditemukan.</p>} />
        </Routes>
      </main>
    </>
  );
}

export default App;
