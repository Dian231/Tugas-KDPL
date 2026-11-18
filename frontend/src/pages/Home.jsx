import { useEffect, useState } from 'react'
import { api } from '../api'

// Halaman publik: tidak perlu login
export default function Home() {
  const [articles, setArticles] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api.articles().then((d) => setArticles(d.articles)).catch((e) => setError(e.message))
  }, [])

  return (
    <section className="wrap">
      <h1>Ensiklopedia esport</h1>
      <p className="lead">Baca artikel tim, turnamen, dan game kompetitif. Tidak perlu akun.</p>
      {error && <p className="error">{error}</p>}
      <div className="list">
        {articles.map((a) => (
          <article key={a.id} className="item">
            <span className="tag">{a.game}</span>
            <h2>{a.title}</h2>
            <p>{a.summary}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
