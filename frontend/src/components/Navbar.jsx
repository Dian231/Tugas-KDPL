import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <div className="navbar__brand">
          <Link to="/" className="navbar__logo">
            <span className="navbar__logo-mark">W</span>
            <span>Wiki<span className="navbar__logo-accent">Arena</span></span>
          </Link>
        </div>

        <button
          type="button"
          className="navbar__toggle"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Buka menu navigasi"
          aria-expanded={menuOpen}
        >
          {menuOpen ? '✕' : '☰'}
        </button>

        <nav className={`navbar__menu ${menuOpen ? 'is-open' : ''}`}>
          <div className="navbar__links">
            <Link to="/" className={`navbar__link ${isActive('/') && !location.hash ? 'is-active' : ''}`}>
              Beranda
            </Link>
            <Link to="/#articles" className={`navbar__link ${location.hash === '#articles' ? 'is-active' : ''}`}>
              Artikel
            </Link>
            <Link to="/matches" className={`navbar__link ${isActive('/matches') ? 'is-active' : ''}`}>
              Pertandingan
            </Link>
            <Link to="/tournaments" className={`navbar__link ${isActive('/tournaments') ? 'is-active' : ''}`}>
              Turnamen
            </Link>
            <Link to="/teams" className={`navbar__link ${isActive('/teams') ? 'is-active' : ''}`}>
              Tim
            </Link>
          </div>

          <div className="navbar__actions">
            {!user && (
              <>
                <Link to="/login" className={`navbar__link ${isActive('/login') ? 'is-active' : ''}`}>
                  Masuk
                </Link>
                <Link to="/register" className="navbar__cta">
                  Daftar
                </Link>
                <Link to="/admin/login" className={`navbar__link navbar__link--subtle ${isActive('/admin/login') ? 'is-active' : ''}`}>
                  Admin
                </Link>
              </>
            )}

            {user && user.role === 'visitor' && (
              <>
                <Link to="/kontribusi/buat" className="navbar__cta">
                  + Buat Artikel
                </Link>
                <Link to="/akun" className={`navbar__link ${isActive('/akun') ? 'is-active' : ''}`}>
                  Kontribusi &amp; Draft Saya
                </Link>
                <Link to="/akun" className="navbar__link navbar__link--subtle">
                  Profil ({user.name})
                </Link>
                <button type="button" className="navbar__button" onClick={handleLogout}>
                  Keluar
                </button>
              </>
            )}

            {user && user.role === 'admin' && (
              <>
                <Link to="/admin" className="navbar__cta">
                  Dashboard Admin
                </Link>
                <span className="navbar__link navbar__link--subtle">{user.name}</span>
                <button type="button" className="navbar__button" onClick={handleLogout}>
                  Keluar
                </button>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
