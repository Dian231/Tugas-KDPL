import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

// role: 'admin' atau 'visitor'
export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="state">Memuat…</p>
  if (!user) return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} replace />
  if (user.role !== role) return <Navigate to="/" replace />
  return children
}
