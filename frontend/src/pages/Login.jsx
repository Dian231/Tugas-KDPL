import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

// Satu komponen, dua portal: portal="visitor" atau portal="admin"
export default function Login({ portal }) {
  const isAdmin = portal === 'admin';
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectNotice = location.state?.message || '';
  const redirectTarget = location.state?.from || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(email, password, portal);
      if (user.role === 'admin') {
        navigate('/admin');
      } else if (redirectTarget && !redirectTarget.startsWith('/admin')) {
        navigate(redirectTarget);
      } else {
        navigate('/akun');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`wrap narrow ${isAdmin ? 'admin' : ''}`}>
      <h1>{isAdmin ? 'Masuk sebagai admin' : 'Masuk ke EsportWiki'}</h1>
      {!isAdmin && redirectNotice && (
        <div
          role="status"
          style={{
            background: 'rgba(255, 102, 0, 0.14)',
            border: '1px solid #ff6600',
            color: '#ffd6b8',
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            marginBottom: '1rem',
            fontSize: '0.92rem',
          }}
        >
          {redirectNotice}
        </div>
      )}
      <form onSubmit={submit}>
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</button>
      </form>
      {!isAdmin && <p className="hint">Belum punya akun? <Link to="/register">Daftar sekarang</Link></p>}
    </section>
  );
}
