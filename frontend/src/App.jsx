import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import ProtectedRoute from './ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import AdminDashboard from './pages/AdminDashboard'
import VisitorDashboard from './pages/VisitorDashboard'

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <header className="nav">
      <Link to="/" className="brand">EsportWiki</Link>
      <nav>
        {!user && (
          <>
            <Link to="/login">Masuk</Link>
            <Link to="/register">Daftar</Link>
            <Link to="/admin/login" className="muted">Admin</Link>
          </>
        )}
        {user && (
          <>
            <Link to={user.role === 'admin' ? '/admin' : '/akun'}>
              {user.name} ({user.role === 'admin' ? 'admin' : 'pengunjung'})
            </Link>
            <button onClick={handleLogout}>Keluar</button>
          </>
        )}
      </nav>
    </header>
  )
}

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login portal="visitor" />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin/login" element={<Login portal="admin" />} />
          <Route path="/akun" element={<ProtectedRoute role="visitor"><VisitorDashboard /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="*" element={<p className="state">Halaman tidak ditemukan.</p>} />
        </Routes>
      </main>
    </>
  )
}
