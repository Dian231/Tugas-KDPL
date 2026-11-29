import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import './AdminTopNav.css';

export default function AdminTopNav({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="admin-topnav">
      <button className="admin-topnav__hamburger" onClick={onToggleSidebar} aria-label="Toggle menu">
        &#9776;
      </button>
      <Link to="/" className="admin-topnav__logo">EsportWiki</Link>
      <div className="admin-topnav__right">
        <button className="admin-topnav__icon" aria-label="Notifications">
          🔔
        </button>
        {user && (
          <div className="admin-topnav__profile">
            <span className="admin-topnav__name">{user.name}</span>
            <button className="admin-topnav__logout" onClick={handleLogout}>Keluar</button>
          </div>
        )}
      </div>
    </header>
  );
}
