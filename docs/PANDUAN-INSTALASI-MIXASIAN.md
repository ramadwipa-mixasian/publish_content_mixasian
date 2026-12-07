# Panduan development Mixasian Publish

Aplikasi terpasang di `D:\Intership Mixasian Project\Mixasian Content Project`. File `artisan` ada langsung di folder ini. PRD, desain FigCraft, dan prototipe HTML tersedia di `docs`. Stack development memakai Laravel, React + TypeScript, Inertia, PostgreSQL, dan Laravel Boost.

## 1. Jalankan proyek yang sudah terpasang

Buka Docker Desktop, lalu jalankan ini dari PowerShell.

```powershell
Set-Location -LiteralPath 'D:\Intership Mixasian Project\Mixasian Content Project'
docker compose up -d --wait db
docker compose up -d frontend
php artisan serve --host=127.0.0.1 --port=8000
```

Buka [http://localhost:8000](http://localhost:8000). Untuk mencoba autentikasi starter kit, buat akun lokal di [halaman registrasi](http://localhost:8000/register), lalu coba masuk ke dashboard. Untuk menghentikan server Laravel gunakan `Ctrl+C`. Jalankan `docker compose stop` untuk menghentikan PostgreSQL dan Vite sambil menyimpan data lokal.

## 2. Siapkan dependensi di komputer baru

Siapkan PHP 8.4 dengan `pdo_pgsql`, Composer 2, dan Docker Desktop. Docker menjalankan PostgreSQL serta Vite dengan Node.js 24 di Linux. Laravel berjalan di Windows. Laravel Boost sudah tercatat sebagai dependensi pengembangan.

Jalankan perintah ini dari folder proyek setelah menyalin atau menggandakan source.

```powershell
composer install
if (-not (Test-Path -LiteralPath '.env')) {
    Copy-Item -LiteralPath '.env.example' -Destination '.env'
    php artisan key:generate
}
docker compose build frontend
docker compose run --rm --no-deps frontend npm ci
```

Isi `DB_PASSWORD` di `.env` dengan password development sebelum membuat database pertama kali. Jalankan `docker compose up -d --wait db`, lalu `php artisan migrate`. Jika volume database sudah pernah dibuat, gunakan kredensial yang sama dengan saat volume tersebut diinisialisasi.

Jika konfigurasi Boost untuk Codex perlu dibuat ulang, jalankan `php artisan boost:install` dan pilih **Codex**. [Laravel Boost](https://laravel.com/docs/13.x/boost#installation)

## 3. Koneksi database

PostgreSQL tersedia di `127.0.0.1:5433` untuk Laravel di Windows. Nama database dari template adalah `mixasian_publish`. Kredensial lokal dibaca dari `.env`. Simpan `.env` di komputer development dan bagikan `.env.example` sebagai template. Jika memakai PostgreSQL yang sudah terpasang, sesuaikan `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD`.

```powershell
php artisan migrate:status
```

[Database Laravel](https://laravel.com/docs/13.x/database#configuration) · [Docker Compose](https://docs.docker.com/reference/cli/docker/compose/up/)

## 4. Verifikasi build dan pengujian

```powershell
docker compose run --rm --no-deps frontend npm run build
docker compose run --rm --no-deps frontend npm run types:check
docker compose run --rm --no-deps frontend php artisan test --compact
```

Tes bawaan starter kit memakai SQLite dalam memori. Database PostgreSQL dipakai oleh aplikasi saat berjalan secara lokal.

## 5. Jalankan worker dan scheduler saat mengembangkan publikasi

Setelah kode fitur publikasi dibuat, jalankan dua perintah ini di terminal terpisah dari folder aplikasi.

| Proses | Perintah |
|---|---|
| Worker publikasi | `php artisan queue:work` |
| Scheduler lokal | `php artisan schedule:work` |
| Cek daftar tugas terjadwal | `php artisan schedule:list` |

Perintah ini menjalankan proses Laravel. Jadwal posting muncul setelah tugas publikasi didaftarkan di kode aplikasi. [Laravel Queue](https://laravel.com/docs/13.x/queues) · [Laravel Scheduler](https://laravel.com/docs/13.x/scheduling)

## 6. Siapkan integrasi saat fiturnya mulai dikerjakan

- **Cloudflare R2.** Buat bucket privat. Saat kode upload mulai memakai R2, pasang adaptor dengan `composer require league/flysystem-aws-s3-v3 --with-all-dependencies`. Gunakan disk `s3` untuk media dan isi `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION=auto`, `AWS_BUCKET`, dan `AWS_ENDPOINT` di `.env`. Endpoint R2 berbentuk `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`. [Penyimpanan Laravel](https://laravel.com/docs/13.x/filesystem#amazon-s3-compatible-filesystems) · [R2 S3 API](https://developers.cloudflare.com/r2/api/s3/api/)
- **Domain Hostinger dan Meta.** Saat server produksi tersedia, arahkan domain atau subdomain Hostinger ke server itu dan aktifkan HTTPS. Gunakan URL callback HTTPS aplikasi sebagai redirect URI ketika mengonfigurasi Facebook Login. Siapkan akun admin produksi, wajibkan 2FA, matikan registrasi publik, dan simpan kredensial di konfigurasi server. [Meta OAuth Redirect URI](https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow/) · [Autentikasi starter kit](https://laravel.com/docs/13.x/starter-kits#authentication)

## Kalau instalasi tersendat

| Gejala | Yang dicek |
|---|---|
| `Could not resolve host: repo.packagist.org` | Composer perlu akses internet untuk mengunduh paket. Cek koneksi dari PowerShell yang dipakai. |
| `could not find driver` saat migrasi PostgreSQL | Cek `pdo_pgsql` dari `php -m` dan lokasi `php.ini` dari `php --ini`. |
| `Connection refused` ke PostgreSQL | Jalankan `docker compose ps` dan cek apakah port di `.env` sesuai dengan port host container. |
| `An Application Control policy has blocked this file` saat installer atau Vite berjalan | Kebijakan Windows memblokir modul native Vite Plus. Jika perangkat dikelola, minta administrator memeriksa pemblokiran, atau gunakan lingkungan pengembangan yang diizinkan untuk menjalankan dependensi resmi. Setelah masalah teratasi, gunakan folder baru jika proses `laravel new` berhenti di tengah. [Panduan App Control Microsoft](https://learn.microsoft.com/en-us/windows/security/application-security/application-control/app-control-for-business/operations/event-id-explanations) |
| `Vite manifest not found` | Nyalakan `docker compose up -d frontend` atau buat aset dengan `docker compose run --rm --no-deps frontend npm run build`. |
| Port web `8000` sudah digunakan | Jalankan `php artisan serve --port=8001` dan sesuaikan `APP_URL`. |
