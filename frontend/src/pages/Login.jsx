import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'

// Satu komponen, dua portal: portal="visitor" atau portal="admin"
export default function Login({ portal }) {
  const isAdmin = portal === 'admin'
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const user = await login(email, password, portal)
      navigate(user.role === 'admin' ? '/admin' : '/akun')
    } catch (err) {
      setError(err.message)   // contoh: "Akun ini bukan admin. Akses ditolak."
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`wrap narrow ${isAdmin ? 'admin' : ''}`}>
      <h1>{isAdmin ? 'Masuk sebagai admin' : 'Masuk sebagai pengunjung'}</h1>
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
      {!isAdmin && <p className="hint">Belum punya akun? <Link to="/register">Daftar</Link></p>}
    </section>
  )
}
