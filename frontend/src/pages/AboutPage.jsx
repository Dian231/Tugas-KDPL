import { Link } from 'react-router-dom';
import './PublicPages.css';

export default function AboutPage() {
  return (
    <div className="pub-wrap">
      <div className="pub-header">
        <div>
          <h1>Tentang EsportWiki</h1>
          <p>Portal berita, ensiklopedia, dan informasi kompetitif esports multi-game.</p>
        </div>
      </div>

      <section className="pub-panel">
        <div className="pub-panel__head">Misi & Sistem Editorial EsportWiki</div>
        <div className="pub-about-body">
          <h2>Portal Informasi Esports Terstruktur</h2>
          <p>
            EsportWiki menyajikan berita terbaru, profil tim, jadwal pertandingan, hasil turnamen,
            serta ensiklopedia komunitas untuk berbagai judul game kompetitif seperti Mobile Legends,
            Valorant, Dota 2, PUBG Mobile, Free Fire, dan League of Legends.
          </p>

          <h2>Kolaborasi & Moderasi Konten</h2>
          <p>
            Pengguna yang terdaftar dapat berkontribusi menulis artikel baru maupun mengajukan revisi
            pada artikel yang sudah terbit. Setiap kiriman dari kontributor melalui proses peninjauan
            oleh tim administrator sebelum dipublikasikan secara langsung ke halaman utama.
          </p>

          <h2>Bergabung sebagai Kontributor</h2>
          <p>
            Ingin ikut melengkapi ensiklopedia esports? Silakan{' '}
            <Link to="/register">daftar akun</Link> atau <Link to="/login">masuk</Link> untuk mulai
            menulis artikel.
          </p>
        </div>
      </section>
    </div>
  );
}
