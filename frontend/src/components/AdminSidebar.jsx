import { Link, useLocation } from 'react-router-dom';
import './AdminSidebar.css';

<<<<<<< HEAD
const ICONS = {
  dashboard: <><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  draft: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /></>,
  pending: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  published: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>,
  logs: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  analytics: <path d="M5 20V10M12 20V4M19 20v-7" />,
  security: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
};

function Icon({ name }) {
  return (
    <svg
      className="admin-sidebar__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

export default function AdminSidebar({ open }) {
  const items = [
    { to: '/admin', label: 'Dashboard', icon: 'dashboard' },
    { to: '/admin/create', label: 'Tambah Artikel', icon: 'plus' },
    { to: '/admin/drafts', label: 'Draft Artikel', icon: 'draft' },
    { to: '/admin/pending', label: 'Menunggu Persetujuan', icon: 'pending' },
    { to: '/admin/published', label: 'Artikel Diterbitkan', icon: 'published' },
    { to: '/admin/logs', label: 'Log Aktivitas', icon: 'logs' },
    { to: '/admin/analytics', label: 'Analytics', icon: 'analytics' },
    { to: '/admin/security', label: 'Security Audit', icon: 'security' },
=======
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
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
  ];

  const location = useLocation();

  return (
    <aside className={`admin-sidebar ${open ? 'open' : 'closed'}`}>
      <nav className="admin-sidebar__nav">
        <ul>
          {items.map((i) => (
<<<<<<< HEAD
            <li key={i.to}>
              <Link
                to={i.to}
                className={`admin-sidebar__link ${location.pathname === i.to ? 'active' : ''}`}
              >
                <Icon name={i.icon} />
=======
            <li key={i.to} className={location.pathname === i.to ? 'active' : ''}>
              <Link to={i.to} className="admin-sidebar__link">
                <span className="admin-sidebar__icon" aria-hidden="true">{i.icon}</span>
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
                {i.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> e82ded634d900e64d0c97dd72f3396d9142fd4be
