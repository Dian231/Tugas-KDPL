import { useAuth } from '../AuthContext'

export default function VisitorDashboard() {
  const { user } = useAuth()
  return (
    <section className="wrap">
      <h1>Halo, {user.name}</h1>
      <p className="lead">Kamu masuk sebagai pengunjung. Fitur seperti simpan artikel dan komentar bisa ditambahkan di sini.</p>
    </section>
  )
}
