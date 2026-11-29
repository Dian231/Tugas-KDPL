import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export const LOGIN_REQUIRED_MSG =
  'Silakan login atau buat akun terlebih dahulu untuk berkontribusi dan mengedit artikel di EsportWiki.';

// role: 'admin' atau 'visitor'
export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p className="state">Memuat…</p>;
  if (!user) {
    if (role === 'admin') {
      return <Navigate to="/admin/login" replace />;
    }
    return <Navigate to="/login" state={{ message: LOGIN_REQUIRED_MSG, from: location.pathname }} replace />;
  }
  if (user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;
  }
  return children;
}
