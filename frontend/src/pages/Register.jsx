import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.register(form.name, form.email, form.password)
      navigate('/login')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="wrap narrow">
      <div style={{ textAlign: 'center', marginBottom: '0.6rem' }}>
        <span className="wa-badge wa-badge--lime">WIKIARENA HUB</span>
      </div>
      <h1>Buat akun WikiArena</h1>
      <p className="auth-sub">Daftar untuk menulis dan mengedit artikel esport.</p>
      <form onSubmit={submit}>
        <label>Nama
          <input value={form.name} onChange={set('name')} placeholder="Nama lengkap"
                 autoComplete="name" required />
        </label>
        <label>Email
          <input type="email" value={form.email} onChange={set('email')} placeholder="nama@email.com"
                 autoComplete="email" required />
        </label>
        <label>Password (minimal 8 karakter)
          <input type="password" value={form.password} onChange={set('password')} placeholder="••••••••"
                 autoComplete="new-password" minLength={8} required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={loading}>{loading ? 'Memproses…' : 'Buat akun'}</button>
      </form>
      <p className="hint">Sudah punya akun? <Link to="/login">Masuk</Link></p>
    </section>
  )
}