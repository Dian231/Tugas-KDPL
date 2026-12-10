# Ruang Lingkup Pengujian Keamanan WikiArena

Dokumen ini menjadi panduan cross testing untuk kelompok penguji eksternal.

## 1. Tujuan Pengujian

Memverifikasi bahwa kontrol keamanan WikiArena berjalan sesuai Security Requirement (SR-01 sampai SR-14), khususnya pada autentikasi, pembatasan percobaan login, session, otorisasi (RBAC dan IDOR), validasi input, perlindungan XSS/CSRF/SQL injection, unggah file, dan audit log.

## 2. Lingkungan Pengujian

| Komponen | Detail |
|---|---|
| Aplikasi | WikiArena, ensiklopedia esports kolaboratif |
| Frontend | `https://wikiarena-ten.vercel.app/` (React, di-hosting di Vercel) |
| Backend API | PHP, REST/JSON, di-hosting di EthioDeploy. Base URL API: `https://tugas-kdpl.ethiodeploy.app/api/` |
| Database | MariaDB |
| Browser | Chrome/Edge terbaru |
| API client | Postman atau curl |
| Tools tambahan | DevTools, Burp Suite |

Seluruh data uji wajib memakai:

- Akun uji yang dibagikan tim (jangan memakai akun pengguna asli)
- Artikel dengan awalan `[QA]`
- Komentar atau revisi dengan awalan `[QA]`

Jangan menggunakan akun, artikel, atau revisi milik pengguna asli.

## 3. Akun Pengujian

| Akun | Role | Penggunaan |
|---|---|---|
| Guest | Tanpa login | Akses publik, login gagal, registrasi, uji file rahasia |
| User A (UA) | Visitor/penulis | Kirim artikel, logout, sesi, IDOR (sebagai pemilik) |
| User B (UB) | Visitor/penulis | IDOR dan eskalasi revisi (sebagai pihak lain) |
| Admin (ADM) | Admin | Persetujuan artikel, unggah thumbnail, Security Audit, Activity Log |
| LOCK | Visitor/penulis | Akun khusus uji lockout (TC-004) |

Kredensial diberikan secara terpisah oleh tim. Jangan menyimpan password di repository atau dokumen publik.

## 4. Cakupan Pengujian

### In Scope

- Registrasi, login, logout, dan session (cookie, regenerasi ID, idle timeout)
- Pembatasan percobaan login (lockout 429)
- RBAC Admin/Visitor dan pemisahan portal login
- IDOR artikel dan eskalasi hak lewat revisi
- Validasi input (batas panjang) dan mass assignment role
- SQL injection pada login dan filter kategori
- Stored XSS pada isi artikel
- CSRF (token, method GET)
- Keamanan unggah gambar
- Audit log (Activity Log dan Security Audit)
- Security headers dan berkas konfigurasi

### Out of Scope

- Pengujian beban/DoS
- Scan aktif yang dapat mengubah atau merusak data
- Pengujian infrastruktur hosting (Vercel dan penyedia database) secara internal
- Penghapusan data pengguna asli
- Perubahan source code atau konfigurasi aplikasi
- Pengujian ulang untuk TC yang belum teruji pada dokumen Laproj4 (cookie Secure/HSTS, `.htaccess`, CSP frontend)

## 5. Tools Pengujian

- Browser + DevTools
- Postman/curl untuk request API
- Burp Suite (hanya untuk proxy dan replay request, bukan active scan)

## 6. Kriteria Keberhasilan

Pengujian dinyatakan berhasil apabila:

- Seluruh 20 test case menghasilkan status dan perilaku sesuai expected result.
- Akses lintas user dan akses visitor ke fungsi admin ditolak HTTP 403.
- Akses tanpa sesi atau dengan cookie yang sudah logout ditolak HTTP 401.
- Percobaan login ke-6 pada akun LOCK menghasilkan HTTP 429.
- Input di luar batas ditolak HTTP 422 dan GET pada endpoint pengubah data ditolak HTTP 405.
- Payload XSS tidak tereksekusi.
- Request tanpa token CSRF ditolak HTTP 403.
- File berbahaya ditolak dan berkas `schema.sql` tidak dapat diunduh.
- Audit log mencatat aktivitas tanpa password/token.
- Data QA dibersihkan setelah pengujian.

## 7. Ketentuan Pelaksanaan

1. Jalankan TC-004 (lockout) paling akhir dan hanya pada akun LOCK. Jangan mengunci akun Admin atau User A/B.
2. TC-007 membutuhkan waktu tunggu 31 menit; mulai lebih awal dan jalankan paralel dengan TC lain (jangan memakai tab User A untuk aktivitas lain selama menunggu).
3. Untuk TC-009 dan TC-010, gunakan artikel dengan awalan `[QA]`. Hapus artikel dan revisi `[QA]` setelah pengujian selesai.
4. TC-014 (XSS) hanya memakai payload yang memunculkan `alert` dan tidak merusak data.
5. Jangan menghapus audit log.
6. Jangan menjalankan active scan atau tools destructive.
7. Simpan bukti berupa screenshot, status code, response body, dan waktu pengujian.
8. Jangan menampilkan cookie, token CSRF, password, atau connection string pada bukti.

## 8. Tabel Test Case

Catatan:
- Base URL: `https://wikiarena-ten.vercel.app/`
- Endpoint POST/PATCH/DELETE wajib memakai cookie sesi dan token CSRF yang valid, kecuali test case memang menguji ketiadaan token.
- Semua data uji memakai akun yang dibagikan tim dan data `[QA]`.
- Kategori test case: Positif, Negatif, Real-World, dan Boundary.

| Test Case ID | Security Requirement / Kategori | Aktor / Role yang Diuji | Skenario Pengujian | Prasyarat / Data Uji | Langkah Pengujian | Expected Result |
|---|---|---|---|---|---|---|
| TC-001 | SR-01, SR-03 — Cookie Sesi (Positif) | Admin | Login admin valid dan cookie sesi aman | Akun Admin valid (dibagikan privat); DevTools terbuka | 1. Buka portal login admin dan login sebagai Admin.<br>2. Buka DevTools → Application → Cookies.<br>3. Periksa atribut cookie sesi. | Login berhasil; cookie sesi bertanda `HttpOnly` dan `SameSite=Strict`. |
| TC-002 | SR-01, SR-11 — Pesan Login Generik (Negatif) | Guest | Pesan gagal login sama untuk password salah dan email tidak terdaftar | Email User A + password salah acak; email `tidakada@esportwiki.test` | 1. Login dengan email User A dan password salah.<br>2. Login dengan email tidak terdaftar.<br>3. Bandingkan kode status dan pesan. | Keduanya HTTP 401 dengan pesan generik identik; percobaan tercatat di log login tanpa password. |
| TC-003 | SR-01, SR-04 — Pemisahan Portal Login (Negatif) | User A | Akun visitor login lewat portal admin ditolak tanpa membocorkan peran | Kredensial User A yang valid | 1. Buka portal login admin.<br>2. Masukkan kredensial User A.<br>3. Periksa respons dan cookie. | HTTP 401 dengan pesan generik (bukan "akun ini bukan admin"); tidak ada cookie sesi; `portal_mismatch` tercatat. |
| TC-004 | SR-02 — Anti Brute-force (Real-World) | Guest | Login gagal berulang dibatasi (lockout) | Akun uji khusus LOCK (bukan Admin); alat kirim request berulang | 1. Kirim 5 login dengan password salah ke akun LOCK.<br>2. Kirim login ke-6 dengan password yang benar.<br>3. Periksa Security Audit. | Percobaan ke-6 ditolak HTTP 429 walau password benar; `login_lockout` tercatat. |
| TC-005 | SR-03 — Logout (Positif) | User A | Logout mematikan sesi, cookie lama tidak bisa dipakai ulang | Akun User A; DevTools atau Postman | 1. Login sebagai User A dan salin request "Artikel Saya" beserta cookie.<br>2. Klik Logout.<br>3. Kirim ulang request tadi dengan cookie lama. | Request ulang ditolak HTTP 401 dan tidak mengembalikan data User A. |
| TC-006 | SR-03 — Session Fixation (Real-World) | User A | ID sesi berganti setelah login | Akun User A; DevTools → Application → Cookies | 1. Catat ID sesi sebagai tamu.<br>2. Login sebagai User A.<br>3. Catat ID sesi baru dan bandingkan. | ID sesi sebelum dan sesudah login berbeda. |
| TC-007 | SR-03 — Idle Timeout (Boundary) | User A | Sesi yang menganggur 30 menit kedaluwarsa | Akun User A; pengatur waktu 31 menit (jalankan paralel dengan TC lain) | 1. Login sebagai User A.<br>2. Diamkan 31 menit tanpa aktivitas.<br>3. Muat ulang "Artikel Saya". | HTTP 401 dan pengguna diminta login ulang. |
| TC-008 | SR-04, SR-11 — RBAC Admin (Negatif) | User A | Visitor mengakses endpoint admin ditolak | Sesi User A; URL endpoint antrean persetujuan admin (dari menu Admin) | 1. Login sebagai User A.<br>2. Panggil endpoint antrean persetujuan admin.<br>3. Periksa Security Audit. | HTTP 403; `forbidden_access` tercatat. |
| TC-009 | SR-05 — IDOR Artikel (Negatif) | User A, User B | User B tidak dapat menghapus artikel milik User A | Draf `[QA]` ART-A1 milik User A (catat ID); sesi User B | 1. Sebagai User A buat draf ART-A1 dan catat ID.<br>2. Login sebagai User B.<br>3. Kirim permintaan hapus ART-A1 dengan token CSRF valid. | HTTP 403; ART-A1 tetap ada di akun User A. |
| TC-010 | SR-05 — Eskalasi Hak Lewat Revisi (Real-World) | User B, Admin | Persetujuan revisi tidak membuat kontributor bisa menghapus artikel Admin | Artikel terbit `[QA]` ART-ADM milik Admin; sesi User B dan Admin | 1. User B ajukan revisi untuk ART-ADM.<br>2. Admin setujui revisi.<br>3. User B kirim permintaan hapus ART-ADM. | HTTP 403; ART-ADM tetap ada dan pemiliknya tetap Admin. |
| TC-011 | SR-06 — CSRF (Negatif) | User A | Permintaan POST tanpa token CSRF ditolak | Sesi User A; jumlah artikel di "Artikel Saya" dicatat | 1. Siapkan request POST pengajuan artikel dari DevTools (Copy as cURL).<br>2. Hapus token CSRF lalu kirim.<br>3. Periksa jumlah artikel. | HTTP 403; tidak ada artikel baru; `csrf_failure` tercatat. |
| TC-012 | SR-06 — Bypass CSRF Lewat GET (Real-World) | User A | Method GET + body tidak dapat mengubah data | Sesi User A; draf `[QA]` milik User A | 1. Siapkan request hapus draf.<br>2. Kirim dengan method GET dan data pada body.<br>3. Periksa draf. | HTTP 405; draf tidak terhapus. |
| TC-013 | SR-07 — Batas Panjang Judul (Boundary) | User A | Batas panjang judul artikel 200 karakter | Judul 200 karakter dan 201 karakter (data sintetis `[QA]`) | 1. Kirim artikel dengan judul 200 karakter.<br>2. Kirim artikel dengan judul 201 karakter.<br>3. Bandingkan hasilnya. | Judul 200 karakter diterima; judul 201 karakter ditolak HTTP 422. |
| TC-014 | SR-08 — Stored XSS (Real-World) | User A, Admin, Guest | Skrip pada isi artikel disanitasi | Isi artikel: `<img src=x onerror=alert(1)>`, `<a href="javascript:alert(1)">x</a>`, `<a href="jav&#x09;ascript:alert(3)">y</a>` | 1. User A kirim artikel `[QA]` berisi payload.<br>2. Admin setujui artikel.<br>3. Buka artikel sebagai Guest dan Inspect Element. | Tidak ada dialog alert; HTML hasil tanpa atribut `on*` dan tanpa `href` berskema `javascript:`. |
| TC-015 | SR-09 — SQL Injection (Negatif) | Guest | Karakter SQL pada login dan filter kategori tidak mengubah hasil | Email login `' OR '1'='1` (password sembarang); parameter kategori `' OR '1'='1` | 1. Login dengan payload pada kolom email.<br>2. Buka daftar artikel dengan payload pada parameter kategori.<br>3. Bandingkan dengan input normal. | Login HTTP 401 seperti kredensial salah; daftar kosong atau HTTP 400; tidak ada galat basis data. |
| TC-016 | SR-10 — Unggah File Berbahaya (Negatif) | Admin | Unggah web-shell dan polyglot ditolak | `shell.php`; GIF berisi teks `<?php ... ?>` (file sintetis aman) | 1. Login sebagai Admin.<br>2. Unggah `shell.php`, lalu GIF polyglot, lewat fitur unggah thumbnail.<br>3. Periksa respons dan Security Audit. | Keduanya ditolak HTTP 400/422; tidak ada file tersimpan; `malicious_upload` tercatat. |
| TC-017 | SR-11 — Integritas Audit Log (Real-World) | User A | Jenis log tidak dapat dipalsukan lewat `record_log` | Sesi User A; jenis log buatan "Login Admin Berhasil" | 1. Login sebagai User A.<br>2. Kirim `record_log` dengan jenis buatan tanpa token CSRF.<br>3. Ulangi dengan token sah dan periksa Activity Log. | Tanpa token HTTP 403; dengan token tersimpan sebagai "Aktivitas Klien" (jenis buatan diabaikan). |
| TC-018 | SR-12 — Security Headers (Positif) | Guest | Header keamanan aktif dan `X-Powered-By` tidak ada | Browser DevTools (tab Network) atau `curl -i` | 1. Buka halaman utama.<br>2. Buka DevTools → Network dan pilih satu request API.<br>3. Periksa Response Headers. | Ada `X-Content-Type-Options`, `X-Frame-Options`, `Content-Security-Policy`, `Referrer-Policy`, `Permissions-Policy`; tanpa `X-Powered-By`. |
| TC-019 | SR-13, SR-04 — Mass Assignment Role (Negatif) | Guest | Field `role=admin` saat registrasi diabaikan server | Email baru `uji.baru1@esportwiki.test`; password `abc12345` | 1. Kirim registrasi dengan body tambahan `role=admin`.<br>2. Login dengan akun baru.<br>3. Panggil endpoint admin. | Akun terbentuk sebagai visitor; endpoint admin HTTP 403. |
| TC-020 | SR-14 — Berkas Rahasia (Real-World) | Guest | `schema.sql` tidak dapat diunduh dari web | Tanpa akun; domain aplikasi | 1. Buka `/schema.sql`.<br>2. Buka `/database/schema.sql`.<br>3. Catat kode status dan isi. | HTTP 403 atau 404 (bukan 200 berisi SQL). |
