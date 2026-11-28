import { Link, useLocation } from 'react-router-dom';
import './AdminSidebar.css';

export default function AdminSidebar({ open, setOpen }) {
  // Navigation items with icons
  const items = [
    { to: '/admin', label: 'Dashboard', icon: '🏠' },
    { to: '/admin/create', label: 'Tambah Artikel', icon: '➕' },
    { to: '/admin/drafts', label: 'Draft Artikel', icon: '📝' },
    { to: '/admin/pending', label: 'Menunggu Persetujuan', icon: '⏳' },
    { to: '/admin/published', label: 'Artikel Diterbitkan', icon: '📢' },
    { to: '/admin/logs', label: 'Log Aktivitas', icon: '📜' },
    { to: '/admin/analytics', label: 'Analytics', icon: '📊' },
    { to: '/admin/security', label: 'Security Audit', icon: '🛡️' },
  ];

  const location = useLocation();

  return (
    <aside className={`admin-sidebar ${open ? 'open' : 'closed'}`}>
      <nav className="admin-sidebar__nav">
        <ul>
          {items.map((i) => (
            <li key={i.to} className={location.pathname === i.to ? 'active' : ''}>
              <Link to={i.to} className="admin-sidebar__link">
                <span className="admin-sidebar__icon" aria-hidden="true">{i.icon}</span>
                {i.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
