import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar__brand">
        <Link to="/" className="navbar__logo">EsportWiki</Link>
      </div>
      <nav className="navbar__menu">
        <Link to="/" className="navbar__link">Beranda</Link>
        <Link to="/matches" className="navbar__link">Pertandingan</Link>
        <Link to="/tournaments" className="navbar__link">Turnamen</Link>
        <Link to="/teams" className="navbar__link">Tim</Link>

        {!user && (
          <>
            <Link to="/login" className="navbar__link">Masuk</Link>
            <Link to="/register" className="navbar__link">Daftar</Link>
            <Link to="/admin/login" className="navbar__link">Admin</Link>
          </>
        )}

        {user && user.role === 'visitor' && (
          <>
            <Link to="/kontribusi/buat" className="navbar__link" style={{ color: '#ff8533', fontWeight: 700 }}>
              + Buat Artikel
            </Link>
            <Link to="/akun" className="navbar__link">Kontribusi & Draft Saya</Link>
            <Link to="/akun" className="navbar__link">Profil ({user.name})</Link>
            <button className="navbar__button" onClick={handleLogout}>Keluar</button>
          </>
        )}

        {user && user.role === 'admin' && (
          <>
            <Link to="/admin" className="navbar__link" style={{ color: '#ff8533', fontWeight: 700 }}>
              Dashboard Admin
            </Link>
            <span className="navbar__link muted">{user.name}</span>
            <button className="navbar__button" onClick={handleLogout}>Keluar</button>
          </>
        )}
      </nav>
    </header>
  );
}
