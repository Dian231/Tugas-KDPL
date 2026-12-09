# EsportWiki (React + PHP)

## 1. Database
Buka MySQL lalu jalankan `backend/schema.sql`.
Sesuaikan `backend/config.php` (user/password MySQL).

## 2. Buat akun admin (sekali saja)
Edit password di `backend/seed_admin.php`, lalu:
    cd backend
    php seed_admin.php

## 3. Jalankan backend
    cd backend
    php -S localhost:8000

## 4. Jalankan frontend
    cd frontend
    npm install
    npm run dev
Buka http://localhost:5173

## Alur akses
- Halaman utama (/) : publik, tanpa login
- /login            : login pengunjung
- /admin/login      : login admin
- Akun visitor login di /admin/login -> ditolak (403)
- Akun admin login di /login         -> ditolak (403)
- Tombol "Keluar" menghapus sesi di server
