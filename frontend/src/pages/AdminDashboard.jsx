import { useEffect, useState } from 'react'
import { useAuth } from '../AuthContext'
import { api } from '../api'

export default function AdminDashboard() {
  const { user } = useAuth()
  const [msg, setMsg] = useState('')

  // Contoh pemanggilan endpoint yang dijaga di server (bukan cuma di React)
  useEffect(() => {
    api.adminArea().then((d) => setMsg(d.message)).catch((e) => setMsg(e.message))
  }, [])

  return (
    <section className="wrap admin">
      <h1>Panel admin</h1>
      <p className="lead">Masuk sebagai {user.email}.</p>
      <p>{msg}</p>
      <p className="hint">Kelola artikel (tambah, ubah, hapus) akan diletakkan di halaman ini.</p>
    </section>
  )
}
