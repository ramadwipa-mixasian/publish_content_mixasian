# PRD: Sistem Manajemen dan Automatisasi Upload Konten untuk Agency

Dec 2, 2026 · @Rama

PRD ini memuat seluruh fitur sistem beserta batasan teknisnya, termasuk batasan dari dokumentasi Meta yang ditemukan pada Desember 2026. Batasan API perlu diverifikasi ulang di developers.facebook.com sebelum pengembangan dimulai.

## 1. Ringkasan proyek

Nama proyek: Sistem Manajemen dan Automatisasi Upload Konten untuk Agency.

Sistem berbasis web untuk membantu agency mengelola dan mengotomatisasi upload konten client secara massal. Alurnya mencakup perencanaan, produksi batch, konfirmasi pemilik, penjadwalan, publikasi otomatis lewat API, dan laporan mingguan untuk Feed, Story, dan Reels ke banyak akun client.

Agency menerima project dari client untuk mengatur upload konten. Saat ini prosesnya manual dan harian. Setiap konten dibuat, diupload, dan diposting satu per satu lewat Meta Business Suite.

### Masalah utama

- Upload harus massal, tidak bisa satu per satu.
- Setiap jenis post memiliki input yang berbeda.
- Agency mengelola banyak akun client dengan jadwal yang berbeda.
- Hasil upload sering blur dan pecah karena kompresi yang tidak terkontrol.
- Jadwal yang sudah dibuat sulit diubah dan harus dihapus lalu diupload ulang.
- Client sulit melihat jadwal posting dan harus login atau bertanya ke agency.
- Client kebingungan cara menghubungkan Page Facebook dan Instagram Bisnis ke agency.

## 2. Tujuan proyek

- Mengotomatisasi publikasi konten massal lewat API.
- Mengurangi waktu pengelolaan konten dengan sistem batch dan penjadwalan otomatis.
- Menyiapkan dan menjadwalkan konten untuk 7 sampai 30 hari ke depan dalam satu sesi kerja.
- Menjaga kualitas upload tetap jernih, tidak blur, dan tidak pecah.
- Membuat jadwal yang bisa diedit tanpa upload ulang.
- Membuat client bisa melihat jadwalnya lewat public link tanpa login.
- Membuat proses koneksi akun mudah dengan tutorial di dalam sistem.

Batasan: tujuan kualitas hanya bisa dijamin sebagian. Sistem bisa memvalidasi file dan mencegah kompresi tambahan, tetapi proses encoding akhir tetap dilakukan Meta.

## 3. Pengguna, peran, dan penugasan

### 3.1 Akun dan hak akses

Agency memulai dengan satu Admin dan dapat menambah akun Team sesuai kebutuhan. Setiap pengguna internal memiliki nama, email unik, kata sandi yang disimpan sebagai hash, peran, dan status akun aktif atau nonaktif. Admin membuat dan menonaktifkan akun Team.

| Peran | Hak akses |
| --- | --- |
| Admin | Mengelola semua client dan konten, membuat akun Team, mengatur penugasan, mengelola koneksi Meta dan kuota, mencatat persetujuan client, mengaktifkan atau mengubah jadwal publikasi, serta membuat dan mencabut public link. |
| Team | Melihat client yang ditugaskan kepadanya. Untuk client tersebut, Team dapat mengunggah aset, membuat dan mengedit draft, mengisi usulan waktu tayang, serta melihat jadwal dan hasil publikasi. Persetujuan dan jadwal publikasi yang sudah aktif dikelola Admin. |

Client membuka kalender lewat public link hanya-baca. Pemilik akun memberikan konfirmasi lewat saluran eksternal seperti WhatsApp. Admin mencatat hasilnya di sistem dan publikasi otomatis hanya berjalan untuk konten yang disetujui.

### 3.2 Hubungan pengguna dengan client dan konten

- Satu pengguna Team dapat menangani beberapa client, dan satu client dapat ditangani beberapa pengguna Team. MVP tidak menetapkan batas jumlah client per pengguna. Admin menetapkan dan mencabut hubungan ini per pengguna dan client.
- Setiap konten milik satu client. Sistem mencatat pengguna yang membuat, terakhir mengedit, dan menyetujui konten jika sudah disetujui.
- Anggota Team yang ditugaskan pada client yang sama dapat bekerja pada draft client tersebut. Nama pembuat konten tetap tercatat ketika penugasan berubah atau akun dinonaktifkan.
- Server memeriksa penugasan saat Team membuka atau mengubah data. Setelah penugasan dicabut, akses Team ke data dan konten client itu berhenti.

### 3.3 Pembagian peran agency dan pemilik akun

- Agency bertanggung jawab atas perencanaan, produksi konten, penjadwalan, publikasi, serta pemantauan dan laporan mingguan.
- Pemilik akun memegang kepemilikan akun, password, akses Business Manager, persetujuan akhir sebelum konten terbit, serta keputusan soal brand, harga, promo, dan klaim.

## 4. Fitur manajemen client dan koneksi akun

### 4.1 Data client

Admin dapat menambah, mengedit, menghapus, dan menugaskan client ke pengguna Team. Setiap client menyimpan nama client, Facebook Page, Instagram Bisnis, status koneksi, dan status token API. Satu client bisa memiliki banyak konten, jadwal, dan laporan yang terpisah.

Batasan:

- Versi pertama mendukung satu Page dan satu akun Instagram Bisnis per client.
- Akses ke akun Meta diberikan lewat Business Manager dan OAuth. Password Facebook dan Instagram tetap dipegang pemilik akun.
- Instagram Bisnis harus sudah terhubung ke Page Facebook sebelum bisa dipakai.

### 4.2 Status koneksi dan token

Fitur: status koneksi Terhubung, Token Expired, atau Perlu Connect Ulang. Jika token expired, sistem memberi notifikasi dan panduan untuk connect ulang. Nama Page dan Instagram Bisnis disinkronkan secara berkala.

Batasan:

- Token harus diperbarui secara berkala agar otomatisasi tetap berjalan.
- Jika token expired atau akses dicabut pemilik, publikasi gagal. Sistem hanya bisa mendeteksi dan memberi notifikasi. Client tetap harus memberi izin ulang di Meta.

## 5. Fitur upload massal, antrian, dan input per jenis post

### 5.1 Upload massal dan kuota harian

Fitur: upload massal dalam satu batch. Setiap konten dalam batch bisa memiliki jadwal yang berbeda, tetapi jadwal dibatasi oleh kuota harian per client.

Kuota harian per client per platform, yang bisa diubah admin:

- Feed: 15 per hari.
- Story: 3 per hari.
- Reels dan Video: 4 per hari.
- Total: 22 per hari per client per platform, dihitung otomatis oleh sistem. Instagram dan Facebook masing-masing punya kuota 22, sehingga konten yang dipublikasikan ke keduanya dihitung di kuota masing-masing.

Sistem membatasi sesuai setting admin, dan tidak pernah melewati kuota Meta. Kuota dibaca dari endpoint content\_publishing\_limit.

Jika admin menjadwalkan lebih dari kuota, sistem memberi peringatan dan menggeser konten otomatis ke hari berikutnya. Konten tidak dipaksa tayang sekaligus, karena batas Meta berupa jendela 24 jam bergerak, bukan reset pukul 00.00.

Kuota dihitung per akun client dan per platform, bukan per agency. Jadi 10 client masing-masing punya kuota sendiri di Instagram dan Facebook.

Batas Meta yang menjadi acuan:

- Instagram: 100 posting API per 24 jam bergerak per akun, dengan carousel dihitung 1. Dokumentasi Meta tidak konsisten, karena halaman referensi endpoint menyebut 50. PRD merencanakan dengan angka 50 sebagai batas aman.
- Facebook Page: Meta tidak menetapkan maksimal post Feed per hari. Yang dibatasi adalah jumlah panggilan API, yaitu 4.800 per 24 jam dikali jumlah engaged users. Reels Facebook dibatasi 30 per 24 jam. Angka Facebook berasal dari klarifikasi pemilik proyek dan perlu diverifikasi ulang di dokumentasi Meta.

Batasan:

- Carousel maksimal 10 item per post.

### 5.2 Antrian upload

Fitur: antrian upload di backend, sehingga puluhan konten bisa diproses tanpa upload satu per satu dan tanpa membuat browser macet. Antrian dipisah per client.

Batasan:

- Container publikasi kedaluwarsa setelah 24 jam. Pembuatan container harus mendekati waktu tayang, bukan saat batch dibuat.
- Media harus bisa diambil dari URL publik. Google Drive atau penyimpanan pribadi tidak cukup tanpa URL publik, sehingga dibutuhkan object storage sendiri.

### 5.3 Input per jenis post

Setiap jenis post memiliki input wajib yang berbeda.

| Jenis post | Input | Batasan utama |
| --- | --- | --- |
| Feed | Jadwal, caption, hashtag, mention, dan satu foto atau carousel. Musik mengikuti bagian 5.4. | Carousel maksimal 10 item. Semua gambar dipotong mengikuti gambar pertama, dengan default rasio 1:1. Musik dari library Instagram tidak didukung API, lihat bagian 5.4. |
| Story | Foto, jadwal, dan Link Label opsional berupa teks visual atau instruksi manual. Tujuan publikasi dapat berupa Instagram Bisnis, Facebook Page, atau keduanya. | Rasio yang disarankan 9:16 dan Story hilang setelah 24 jam. Stiker link di luar cakupan. Musik untuk Story video mengikuti bagian 5.4. |
| Reels | Video, caption, hashtag, mention, jadwal, dan cover. | Reels tidak bisa masuk carousel. Musik mengikuti bagian 5.4. Parameter cover perlu dicek di dokumentasi Meta. |

Catatan: musik diatur di bagian 5.4 dan bersifat opsional. Link Label berupa teks visual atau instruksi manual (lihat bagian 14).

### 5.4 Fitur Musik

#### Prinsip utama

- Musik adalah fitur opsional, non-blocking, dan default mati.
- Jika musik dimatikan atau gagal, publish tetap berjalan 100 persen tanpa musik. Kegagalan musik tidak boleh membatalkan publish.
- Musik dibagi menjadi tiga lapis yang terpisah. Lapis 2B adalah cabang khusus untuk foto.
- Lagu hanya berasal dari Audio API Meta, Sound Collection Meta yang sudah diunduh, atau file MP3 yang diupload admin.
- Hasil olahan musik selalu disimpan sebagai file turunan. File asli tidak pernah ditimpa.

#### Ringkasan lapis

| Lapis | Format | Otomatis? | Syarat |
| --- | --- | --- | --- |
| Lapis 1: Audio API | Reels | Sebagian, admin pilih lagu | Facebook Login, bukan Instagram Login. Admin memilih lagu dari hasil GET /ig\_audio, lalu audio\_id dikirim di audio\_configuration. |
| Lapis 2: Sound Collection + FFmpeg | Reels (fallback Lapis 1), Story video, Feed video | Ya | Sound Collection Meta yang sudah diunduh, atau MP3 yang diupload admin. |
| Lapis 2B: Foto jadi video | Feed foto | Tidak, admin memilih | Admin memilih publish tanpa musik, atau mengubah foto jadi video 5 sampai 7 detik dengan musik. |
| Lapis 3: Manual | Lagu di luar Lapis 1 dan 2 | Tidak, sistem hanya memberi notifikasi | Admin menambahkan musik di aplikasi Instagram, lalu publish dan update status. |

Lapis 1 dan Lapis 2 hanya berjalan jika pakai\_musik bernilai true (lihat bagian Kontrol).

#### Lapis 1: Audio API untuk Reels

Alur:

1. Admin mengisi kata kunci lagu di konten yang pakai\_musik bernilai true.
2. music\_service mencari lagu lewat GET /ig\_audio dengan audio\_type=music.
3. Sistem menampilkan 5 sampai 10 hasil pencarian ke admin.
4. Admin memilih 1 lagu. Sistem dilarang memilih lagu sendiri.
5. Sistem menyimpan audio\_id dari lagu yang dipilih admin, beserta audio\_volume dan video\_volume.
6. music\_service mengembalikan video\_final\_url, audio\_id, audio\_volume, dan video\_volume ke modul publish. Modul publish meneruskan keempat parameter itu ke API Meta saat membuat container Reels, tanpa memprosesnya. Jika publish berhasil, music\_mode = lapis\_1 dan music\_status = sukses.
7. Jika pencarian kosong atau audio\_id tidak valid, music\_service lanjut ke Lapis 2.

Batasan: Lapis 1 hanya untuk Reels, bukan Feed, Carousel, atau Story. Lagu yang tersedia hanya yang diizinkan untuk pihak ketiga, dan daftarnya bisa berbeda dari aplikasi Instagram.

Yang tidak boleh dilakukan:

- Memakai Instagram Login untuk Lapis 1.
- Mengirim audio\_id yang tidak berasal dari hasil pencarian GET /ig\_audio yang dipilih admin.
- Memilih lagu sendiri tanpa pilihan admin.
- Memakai Lapis 1 untuk Feed, Carousel, atau Story.
- Memproses audio di modul publish, atau membuat container Reels di luar modul publish.

#### Lapis 2: Sound Collection + FFmpeg (otomatis)

Alur:

1. music\_service mengambil lagu dari Sound Collection Meta yang sudah diunduh, atau file MP3 yang diupload admin.
2. music\_service menggabungkan video dan lagu dengan FFmpeg, lalu menghasilkan file baru.
3. File hasil mix disimpan sebagai file turunan. File asli tetap tersimpan.
4. music\_service mengirim video\_final\_url dari file hasil mix ke modul publish.
5. Jika mix gagal, publish memakai video asli tanpa musik, dan log mencatat error. music\_status = fallback\_tanpa\_musik.

Ketentuan lisensi: Sound Collection hanya boleh dipakai di platform Meta, tidak di YouTube atau TikTok. Admin bertanggung jawab atas hak lisensi file MP3 yang diupload.

Yang tidak boleh dilakukan:

- Mengambil lagu dari library Instagram secara tidak sah, misalnya dengan mengunduh dari aplikasi.
- Menimpa file asli.
- Memakai Sound Collection di platform selain Meta.

#### Lapis 2B: Foto jadi video (Feed foto, manual)

Alur:

1. Untuk konten Feed foto dengan pakai\_musik bernilai true, sistem menampilkan dua pilihan ke admin: publish sebagai foto tanpa musik, atau ubah jadi video.
2. Jika admin memilih foto tanpa musik, pakai\_musik menjadi false, music\_mode = tanpa\_musik, dan music\_status dikosongkan.
3. Jika admin memilih ubah jadi video, admin memilih durasi 5 sampai 7 detik dan format publish, yaitu Feed video atau Reels. music\_service membuat video dari foto dengan FFmpeg, memberi lagu dari sumber Lapis 2, lalu menyimpan hasilnya sebagai file turunan.
4. Video hasil dikirim ke modul publish sebagai video\_final\_url. music\_mode = lapis\_2, music\_status = sukses.
5. Video hasil dihitung ke kuota format yang dipilih, sesuai aturan di bagian 5.1.

Yang tidak boleh dilakukan:

- Mengubah foto jadi video secara otomatis.
- Mengganti format publish tanpa pilihan admin.
- Menimpa foto asli.

#### Lapis 3: Manual lewat notifikasi

Alur:

1. Jika Lapis 1 dan Lapis 2 tidak berhasil, music\_status = perlu\_manual, music\_mode = lapis\_3, dan status konten menjadi Perlu Tambah Musik Manual.
2. Sistem mengirim notifikasi ke admin.
3. Admin menambahkan musik di aplikasi Instagram, lalu mempublikasikan konten secara manual.
4. Admin mengubah status konten menjadi Terbit Manual.

Yang tidak boleh dilakukan:

- Publish otomatis untuk Lapis 3.
- Mengambil lagu trending dari library Instagram.

#### Kontrol

- MUSIC\_ENABLED (global): true atau false. Jika false, UI musik disembunyikan dan music\_service tidak dipanggil. Semua konten publish tanpa musik.
- music\_enabled (per client): true atau false. Jika false, opsi musik disembunyikan untuk client tersebut.
- pakai\_musik (per konten): default false. Admin harus mencentang sendiri. Sistem tidak boleh mengubahnya menjadi true secara otomatis.
- Musik hanya berjalan jika MUSIC\_ENABLED, music\_enabled, dan pakai\_musik semuanya bernilai true.

#### Field database wajib per konten

- pakai\_musik: boolean, default false.
- music\_mode: lapis\_1, lapis\_2, lapis\_3, atau tanpa\_musik. Nilainya menunjukkan jalur yang akhirnya dipakai. Lapis 2B disimpan sebagai lapis\_2. Untuk lapis\_1, audio\_id, audio\_volume, dan video\_volume ikut disimpan per konten.
- music\_status: sukses (musik terpasang dan publish berhasil), fallback\_tanpa\_musik (musik gagal atau tidak tersedia, publish tanpa musik), perlu\_manual (menunggu admin di Lapis 3), atau gagal (musik dan publish tanpa musik sama-sama gagal, konten ditandai Gagal Terbit dan admin diberi notifikasi).
- Jika pakai\_musik bernilai false, music\_mode = tanpa\_musik dan music\_status kosong (null).

#### Modul dan pemisahan kode untuk AI Agent

- Modul publish inti hanya menerima empat parameter dari music\_service: video\_final\_url, audio\_id, audio\_volume, dan video\_volume. Modul ini hanya meneruskan keempat parameter itu ke API Meta saat membuat container Reels, tanpa memprosesnya.
- Modul publish dilarang punya logika musik, dilarang mengimpor FFmpeg atau Audio API, dan dilarang membuat container kedua.
- Semua logika musik ada di service terpisah bernama music\_service, dengan fungsi get\_final\_video(). music\_service dilarang membuat container Reels sendiri.
- get\_final\_video() mengembalikan video\_final\_url, audio\_id, audio\_volume, dan video\_volume. Untuk Lapis 2, Lapis 2B, Lapis 3, dan tanpa musik, audio\_id bernilai null, karena musik sudah tergabung di video\_final\_url atau memang tidak ada.
- Urutan build: publish tanpa musik harus berjalan 100 persen dulu. Modul musik dibangun setelah itu.

#### Aturan keras untuk AI Agent

1. Musik default mati. Tidak ada lagu yang terpasang tanpa centang admin pada pakai\_musik.
2. Publish tidak menunggu dan tidak gagal karena musik. Jika musik gagal, publish lanjut tanpa musik.
3. Modul publish inti tidak mengimpor FFmpeg atau Audio API.
4. Publish tanpa musik harus berjalan 100 persen sebelum modul musik dibuat.
5. File asli tidak pernah ditimpa. Setiap hasil olahan disimpan sebagai file turunan baru.
6. Lagu hanya berasal dari Audio API Meta, Sound Collection Meta yang sudah diunduh, atau file MP3 yang diupload admin.
7. Dilarang mengambil lagu dari library Instagram secara tidak sah.
8. Dilarang menulis atau mengimplementasikan musik library Instagram untuk Feed dan Story lewat API. Itu tidak didukung.
9. Sound Collection hanya dipakai di platform Meta, tidak di YouTube atau TikTok.
10. Lapis 2B dan Lapis 3 tidak pernah berjalan otomatis.
11. Setiap kejadian musik dicatat di log, termasuk audio\_id yang gagal dan error FFmpeg.

#### Kriteria berhasil

- 80 persen konten dengan pakai\_musik bernilai true berhasil memasang musik lewat Lapis 1 atau Lapis 2, tanpa jatuh ke Lapis 3.
- 0 persen konten gagal publish hanya karena musik gagal.
- 100 persen file asli tersimpan.

#### Sumber musik

- [Instagram Audio API](https://developers.facebook.com/docs/instagram-platform/content-publishing/audio-api/), ditemukan lewat pencarian dan perlu dibaca penuh sebelum implementasi.
- [Changelog Instagram Platform](https://developers.facebook.com/docs/instagram-platform/changelog), entri 1 Juni 2026 untuk Audio API.

## 6. Fitur kualitas upload dan validasi file

Fitur: sistem memvalidasi resolusi, rasio aspek, ukuran file, dan durasi sebelum upload. Sistem menyimpan file asli, hanya mengirim versi yang sesuai standar API, memberi peringatan jika resolusi terlalu rendah, dan menampilkan pratinjau kualitas sebelum posting.

Rekomendasi resolusi: Feed 1080 x 1080 atau 1080 x 1350. Story dan Reels 1080 x 1920.

Batasan:

- Meta tetap melakukan encoding dan kompresi. Hasil akhir bergantung pada file asli dan proses Meta, sehingga target tidak blur harus diukur sebagai kriteria teknis, bukan jaminan.
- Gambar hanya didukung dalam format JPEG. Format lain, termasuk varian JPEG seperti MPO dan JPS, tidak didukung.
- Video memakai codec H.264 atau HEVC dengan audio AAC maksimal 48 kHz. Frame rate harus 23 sampai 60 FPS.
- Container yang didukung adalah MOV atau MP4, dengan moov atom di awal file.
- Foto Story maksimal 8 MB.
- Carousel dengan rasio campuran akan dipotong mengikuti gambar pertama. Validasi harus memeriksa rasio setiap item dan memberi peringatan.
- Batas durasi Reels dan Story mengikuti aturan Meta terbaru dan perlu dicek ulang sebelum pengembangan.
- Pratinjau sebaiknya menampilkan hasil crop Feed, Story, dan Reels, bukan hanya file asli.

## 7. Fitur penjadwalan, edit jadwal, dan publikasi otomatis

### 7.1 Penjadwalan

Fitur: Admin menentukan tanggal dan jam tayang untuk konten yang sudah disetujui. Team dapat mengisi usulan waktu tayang di draft client yang ditugaskan. Konten yang jadwalnya dibatalkan kembali ke status Draft tanpa dihapus.

Batasan:

- Instagram tidak menyediakan penjadwalan native lewat API. Sistem harus menyimpan jadwal dan memicu publikasi sendiri.
- Facebook punya penjadwalan native, tetapi waktu tayangnya harus antara 10 menit dan 30 hari dari saat request.
- Agar konsisten, semua jadwal dikelola di backend dan tidak bergantung pada penjadwalan Meta.

### 7.2 Edit jadwal

Fitur: sebelum terbit, Admin dapat mengedit tanggal dan jam, caption, cover, serta urutan posting. Team dapat mengedit draft client yang ditugaskan. Setiap perubahan jadwal dicatat dengan jadwal lama, jadwal baru, waktu perubahan, dan pengguna yang mengubahnya. Antrian API diperbarui otomatis.

Batasan:

- Mengubah tanggal atau jam tidak memerlukan upload ulang, selama file asli masih tersimpan.
- Caption dan cover dikirim saat container dibuat. Karena itu, perubahan keduanya harus membuat container baru sebelum waktu tayang.
- Container yang sudah kedaluwarsa harus dibuat ulang saat publikasi.

### 7.3 Publikasi otomatis

Fitur: saat jadwal tiba, backend mengirim request ke API Meta, menyimpan ID posting, lalu mengubah status menjadi Terbit Otomatis atau Gagal Terbit. Jika gagal, sistem memberi notifikasi beserta alasannya.

Batasan:

- Publikasi Instagram berjalan dalam tiga langkah: membuat container, memeriksa status container, lalu mempublikasikannya.
- Batas posting per akun ikut berlaku. Sistem membaca kuota dari content\_publishing\_limit sebelum publikasi, sesuai bagian 5.1.
- Usulan: retry hanya untuk error sementara, seperti rate limit atau gangguan jaringan. Error permanen, seperti token tidak valid atau format tidak sesuai, langsung dinotifikasi tanpa retry berulang.

## 8. Fitur public link, tutorial koneksi, dan repurpose

### 8.1 Public link jadwal

Fitur: public link khusus per client yang bisa dibuka tanpa login. Public link bersifat view-only dan tidak memiliki tombol apa pun.

Isi public link: kalender jadwal, tanggal dan jam posting, pratinjau foto atau video, caption, dan status (Menunggu Konfirmasi, Disetujui, Terjadwal, atau Terbit).

Alur konfirmasi: approval tetap dilakukan lewat WhatsApp. Admin mengubah status menjadi Disetujui secara manual di sistem.

Batasan:

- Client tidak bisa mengklik apa pun yang mengubah data, dan tidak bisa mengubah jadwal atau mengakses akun.
- Keamanan cukup dengan token acak yang sulit ditebak di URL. Tidak perlu login atau proteksi tombol.
- Jika link tersebar, admin membuat link baru dan menonaktifkan link lama.

### 8.2 Tutorial koneksi akun

Fitur: tutorial untuk client dan pengelola dalam bentuk teks, checklist, dan video singkat. Langkahnya: pastikan Page dan Instagram Bisnis terhubung, berikan akses lewat Meta Business Suite, izinkan posting dan Insights, sambungkan token API ke sistem, lalu cek status sampai Terhubung. Status tutorial: Belum Mulai, Sedang Proses, atau Sudah Terhubung. Jika koneksi gagal, sistem menampilkan pesan error dan langkah perbaikannya.

Batasan:

- Client tidak punya login, sehingga langkah menyambungkan token perlu berupa alur OAuth yang kembali ke sistem, bukan input token manual.
- Page harus menyelesaikan Page Publishing Authorization (PPA) sebelum bisa dipublikasikan lewat API. Sistem tidak bisa mendeteksi kebutuhan PPA, jadi tutorial menganjurkan penyelesaiannya sejak awal.
- Aplikasi yang mengelola akun milik pihak lain biasanya memerlukan App Review dan Business Verification. Ini di luar dokumen yang diperiksa dan perlu dicek di developers.facebook.com.
- Teks dan video tutorial harus diperbarui setiap kali alur Meta berubah.

### 8.3 Repurpose dan crop

Fitur: satu video utama bisa dipakai untuk Reels, Story, dan Feed. Sistem menyediakan fitur crop manual per rasio. File asli dipertahankan, hasil crop disimpan sebagai file turunan, dan file asli tidak pernah ditimpa.

Alur crop:

1. Admin mengupload satu video asli 9:16.
2. Sistem menampilkan pratinjau crop untuk 1:1 dan 4:5, dengan garis safe area di tengah.
3. Admin menggeser area crop secara manual. Jika hasilnya kurang baik, admin bisa mengupload file terpisah khusus untuk Feed.
4. Sistem menyimpan dua file: file asli dan file hasil crop.
5. API menerima file hasil crop, bukan file asli yang dipotong paksa.

Preset crop manual: 1:1, 4:5, dan 9:16, mirip cropper di Canva.

Batasan:

- Tidak ada auto crop berbasis AI di versi pertama, karena wajah atau teks bisa ikut terpotong.
- Reels tidak bisa menjadi item carousel. Video untuk carousel harus dibuat sebagai item video biasa, bukan Reels.

## 9. Laporan, insights, dan metrik mingguan

### 9.1 Tampilan laporan

Fitur: ringkasan mingguan per client, tabel perbandingan minggu ini dan minggu lalu, daftar konten terbaik dan konten yang kurang, grafik Reach, Interaksi, dan pertumbuhan Followers, kolom insight dan rencana minggu depan, serta status API per konten (berhasil terbit, gagal terbit, atau masih terjadwal). Tampilannya mirip Insights di Meta Business Suite, tetapi dirapikan per client dan per minggu.

Batasan:

- Data diambil secara berkala lalu disimpan sebagai snapshot. Story hilang setelah 24 jam, dan perbandingan minggu membutuhkan data historis yang harus disimpan sendiri.
- Pertumbuhan Followers dihitung dari selisih snapshot awal dan akhir minggu.
- Jika metrik sebuah konten gagal diambil, nilainya ditandai kosong, bukan dihitung sebagai nol.

### 9.2 Metrik mingguan

| Metrik | Definisi | Catatan batasan |
| --- | --- | --- |
| Reach (Jangkauan) | Jumlah akun unik yang melihat konten minggu ini. | Ketersediaan per jenis post perlu dicek di dokumentasi Meta. |
| Impressions (Tayangan) | Jumlah kali konten muncul di layar, termasuk tayangan berulang dari orang yang sama. | Tidak tersedia untuk media yang dibuat setelah 2 Juli 2024. Gunakan Views sebagai gantinya. |
| Views (Pemutaran) | Jumlah pemutaran Reels dan Video. | Pengganti Impressions untuk Reels dan Video. Ketersediaannya untuk Feed dan Story perlu dicek. |
| Interaksi | Total Likes, Comments, Shares, dan Saves. | Dihitung sistem dari metrik API. |
| Engagement Rate | Interaksi dibagi Reach, dikali 100 persen. | Kosong jika Reach tidak tersedia. |
| Pertumbuhan Followers | Selisih jumlah followers awal dan akhir minggu. | Membutuhkan snapshot berkala. |
| Kunjungan Profil | Jumlah orang yang membuka profil setelah melihat konten. | Ketersediaan perlu dicek. |
| Klik Link | Jumlah klik link di bio atau di Story. | Klik link Story hanya tersedia lewat jalur Instagram API with Facebook Login. |

Metrik tambahan per jenis post: Reels dan Video memakai Views, rata-rata waktu tonton, Shares, dan Saves. Story memakai Views per Story, Replies, dan Exits. Feed memakai Likes, Comments, Saves, dan Shares.

Batasan: setiap metrik per jenis post harus dicek satu per satu di dokumentasi Meta sebelum desain database. Jangan diasumsikan tersedia.

## 10. API dan integrasi

### 10.1 API yang digunakan

- Meta Graph API: akses utama ke Page dan akun bisnis.
- Facebook Graph API: publikasi ke Facebook Page untuk posting Feed dan Video, serta pengambilan metrik Page.
- Instagram Graph API: publikasi Feed, Reels, dan Story, serta pengambilan metrik Instagram.
- Meta Business Suite: pemberian akses awal dari client.

Facebook Page Story dipublikasikan melalui [Facebook Stories API](https://developers.facebook.com/documentation/video-api/page-stories-api). Publikasi menggunakan Page Access Token yang valid dengan akses CREATE_CONTENT dan izin pages_manage_posts, pages_read_engagement, serta pages_show_list.

### 10.2 Alur API

1. Sistem menyimpan konten, caption, media, dan jadwal.
2. Saat jadwal tiba, backend mengirim request ke API Meta sesuai platform setiap akun tujuan. Untuk Facebook Page Story, media diunggah terlebih dahulu lalu dipublikasikan melalui Facebook Stories API.
3. API Meta mempublikasikan konten ke Page atau Instagram Bisnis client.
4. API mengembalikan ID posting dan status.
5. Sistem menyimpan ID posting dan mengubah status.
6. Sistem mengambil metrik lewat Insights API secara berkala.

### 10.3 Kebutuhan dan batasan API

Kebutuhan:

- Page Access Token yang valid dan bisa diperbarui otomatis.
- Instagram Business Account ID dan Page ID untuk setiap client.
- Izin untuk pengelolaan posting, publikasi konten, dan pembacaan Insights.
- Pengecekan status berkala untuk posting dan metrik terbaru.
- Penanganan token expired, rate limit, dan gagal posting, dengan retry dan notifikasi ke pengelola.

Batasan:

- Publikasi tetap mengikuti aturan dan limit Meta.
- Validasi format, ukuran, rasio, dan durasi Story mengikuti ketentuan platform untuk setiap akun tujuan.
- Stiker link Story tidak bisa dipublikasikan, sehingga Link Label tidak bisa dipenuhi lewat API.
- Musik dari library Instagram tidak tersedia untuk Feed dan Story lewat API. Musik Reels memakai Audio API, dengan jalur fallback di bagian 5.4.
- Status publikasi perlu dicek lewat endpoint status container secara berkala.

### 10.4 Integrasi lain

- Google Drive atau penyimpanan file untuk aset. Batasan: media harus bisa diakses dari URL publik saat publikasi, sehingga Google Drive saja tidak cukup. Gunakan object storage.
- Scheduler dan antrian di backend, wajib untuk publikasi tepat waktu. Scheduler harus berjalan di server, bukan di browser.
- Public link untuk client, lihat bagian 8.1.
- Riwayat dan log untuk status konten, perubahan jadwal, dan log API. Batasan: kebijakan retensi log dan data client perlu ditentukan. Catatan tambahan di luar PRD asli: data pribadi client perlu dikelola sesuai UU Pelindungan Data Pribadi (UU No. 27 Tahun 2022).

## 11. Alur kerja utama

1. Onboarding client: Admin menugaskan anggota Team bila diperlukan. Client mengikuti tutorial dan memberi akses Page serta Instagram Bisnis lewat Meta Business Suite tanpa berbagi password. Sistem menyimpan Page ID dan Instagram Business Account ID.
2. Perencanaan: agency mengisi kalender konten untuk 7 sampai 30 hari ke depan.
3. Produksi batch: Admin atau anggota Team yang ditugaskan membuat banyak konten dalam satu sesi. Satu video utama bisa dipakai untuk Reels, Story, dan Feed, dengan batasan repurpose di bagian 8.3.
4. Konfirmasi batch: agency membagikan public link jadwal ke pemilik. Pemilik memberi approve atau revisi lewat WhatsApp, di luar sistem. Konten yang direvisi kembali ke tahap produksi.
5. Update status: Admin mengubah status menjadi Disetujui setelah menerima konfirmasi pemilik akun.
6. Penjadwalan: Admin menetapkan atau mengubah tanggal dan jam tayang konten yang sudah disetujui sebelum publikasi.
7. Publikasi otomatis: saat jadwal tiba, sistem mengirim request ke API Meta. Tujuannya, sistem tidak perlu dibuka manual untuk posting.
8. Update status otomatis: sistem menyimpan ID posting dan mengubah status menjadi Terbit Otomatis atau Gagal Terbit.
9. Laporan otomatis: sistem mengambil metrik lewat Insights API untuk laporan mingguan.

Batasan alur:

- Langkah 1 bergantung pada PPA dan kemungkinan App Review.
- Langkah 4 berjalan di luar sistem, sehingga status hanya berubah setelah Admin memperbaruinya.
- Langkah 7 bergantung pada batas posting per akun dan masa berlaku container 24 jam.

## 12. Kriteria keberhasilan

- Publikasi massal berjalan otomatis sesuai jadwal tanpa upload manual ke Meta Business Suite.
- Sistem menjadwalkan batch sesuai kuota harian per client per platform (15 Feed, 3 Story, 4 Reels atau Video) tanpa melewati kuota Meta.
- Waktu pengelolaan konten berkurang minimal 50 persen dibanding cara manual.
- Agency bisa menjadwalkan konten 14 sampai 30 hari ke depan dalam satu sesi kerja.
- Jadwal yang gagal terdeteksi lewat notifikasi dalam 15 menit.
- Kualitas upload lolos validasi teknis sebelum posting, yaitu resolusi, rasio, codec, dan ukuran file.
- Saat fitur Story tersedia, admin dapat menjadwalkan media yang sama untuk Instagram dan Facebook Page dari satu form. Sistem mencatat hasil publikasi untuk setiap akun tujuan.
- Jadwal bisa diedit tanpa upload ulang.
- Konfirmasi pemilik selesai dalam satu putaran batch lewat public link, tidak tersebar di banyak chat.
- Setiap client memiliki kalender, aset, dan laporan yang terpisah dan tidak tercampur. Team hanya dapat mengakses data client yang sedang ditugaskan kepadanya.
- Laporan mingguan bisa dilihat per client dalam satu tampilan dengan data dari API.
- Jika publikasi gagal, sistem memberi notifikasi dan alasan yang jelas.
- Client bisa connect akun sendiri dengan mengikuti tutorial di dalam sistem.

Batasan kriteria:

- Target pengurangan waktu 50 persen belum punya baseline. Waktu kerja manual saat ini perlu diukur sebelum rollout.
- Notifikasi 15 menit bergantung pada frekuensi pengecekan status. Kegagalan dari Meta atau token expired tetap bisa terjadi, tetapi harus terdeteksi dalam waktu tersebut.
- Kriteria kualitas diganti dari tidak blur menjadi validasi teknis, karena hasil akhir tetap bergantung pada proses Meta.
- Kriteria client connect sendiri hanya bisa dipenuhi setelah alur OAuth dibuat, lihat bagian 8.2.

## 13. Asumsi, batasan, dan risiko

Asumsi dari PRD asli:

- Client sudah memiliki Page Facebook dan Instagram Bisnis yang saling terhubung.
- Akses diberikan lewat undangan Business Manager, bukan dengan berbagi password.
- Sistem adalah alat bantu manajemen dan automatisasi. Publikasi akhir tetap mengikuti aturan dan limit Meta.
- Versi pertama mendukung akun internal Admin dan Team serta satu Facebook Page dan satu akun Instagram Bisnis per client.
- Token API harus diperbarui secara berkala agar automatisasi tetap berjalan.
- Kualitas akhir bergantung pada file asli dan kompresi Meta. Sistem bertugas mencegah kompresi tambahan yang membuat hasil blur.

Risiko tambahan dari analisis, tidak ada di PRD asli:

- App Review dan Business Verification bisa memakan waktu dan menjadi penghambat utama.
- Perubahan versi Graph API bisa mengubah field atau metrik yang dipakai.
- Stiker link Story tidak tersedia. Musik Feed dan Story dari library Instagram juga tidak tersedia lewat API, dan musik Reels bergantung pada Audio API (lihat bagian 5.4). Jika salah satu wajib bagi client, cakupan perlu dirundingkan ulang.
- Token expired bisa menghentikan publikasi banyak client sekaligus jika notifikasi tidak cepat sampai.
- Data pribadi client perlu kebijakan pengelolaan sesuai UU Pelindungan Data Pribadi.

## 14. Ringkasan batasan API

| Batasan | Dampak pada PRD | Tindakan |
| --- | --- | --- |
| Stiker link Story tidak bisa dipublikasikan | Fitur Link Label tidak bisa dipenuhi | Tulis link sebagai CTA di gambar, atau client menambahkan stiker manual |
| Musik dari library Instagram tidak didukung API untuk Feed dan Story | Musik Feed dan Story harus memakai jalur di bagian 5.4 | Pisahkan dari publish inti, lihat bagian 5.4 |
| Audio API untuk Reels hanya lewat Facebook Login | Lapis 1 tidak jalan dengan Instagram Login | Metode login terkunci ke Facebook Login, lihat bagian 5.4 |
| Instagram tidak punya penjadwalan native | Scheduler di backend wajib dibangun | Buat worker terjadwal |
| Container kedaluwarsa setelah 24 jam | Container harus dibuat mendekati waktu tayang | Jadwalkan pembuatan container per post |
| Instagram 100 posting per 24 jam bergerak per akun, carousel dihitung 1 (referensi endpoint menyebut 50) | Kuota harian per client per platform harus di bawah batas Meta | Rencanakan 50, baca endpoint content\_publishing\_limit |
| Facebook: 4.800 panggilan API per 24 jam dikali engaged users | Kuota Facebook bergantung pada jumlah engaged users | Verifikasi ulang di dokumentasi Meta |
| Facebook Reels maksimal 30 per 24 jam | Kuota Reels Facebook dibatasi | Masukkan ke kuota harian Reels dan Video |
| Carousel maksimal 10 item | Batch carousel harus dipecah | Validasi jumlah item |
| Semua gambar carousel dipotong mengikuti gambar pertama | Rasio campuran terpotong | Validasi rasio per carousel |
| Reels tidak bisa menjadi item carousel | Repurpose ke carousel terbatas | Pisahkan jenis post |
| Media harus bisa diakses dari URL publik | Google Drive saja tidak cukup | Gunakan object storage |
| PPA wajib untuk sebagian Page | Publikasi bisa gagal | Tambahkan langkah PPA ke tutorial |
| Impressions tidak tersedia untuk media baru | Metrik laporan berubah | Gunakan Views |
| Klik link Story hanya lewat Facebook Login | Metode login terkunci ke Facebook Login, jadi metrik klik link Story bisa dipakai | Sudah dikunci, lihat bagian 15 |
| Story hilang setelah 24 jam | Insight Story harus disimpan berkala | Jalankan job pengambilan metrik harian |
| Penjadwalan Facebook 10 menit sampai 30 hari | Jadwal panjang harus dikelola di backend | Semua jadwal dikelola di backend |
| Gambar hanya didukung dalam format JPEG | Format lain harus dikonversi | Validasi dan konversi saat upload |

## 15. Keputusan terkunci dan usulan fase

Keputusan yang sudah dikunci:

- Kuota harian per client per platform: Feed 15, Story 3, Reels dan Video 4, total 22 per platform. Admin bisa mengubah angka ini, dan sistem tidak pernah melewati kuota Meta.
- Public link bersifat view-only tanpa tombol apa pun. Approval tetap lewat WhatsApp.
- Repurpose memakai crop manual per rasio. File asli dipertahankan, dan tidak ada auto crop AI di versi pertama.
- Koneksi akun Meta memakai Facebook Login. Alasannya: Lapis 1 Audio API hanya berjalan dengan Facebook Login, dan metrik klik link Story tersedia lewat jalur yang sama. Akun internal Admin dan Team memakai email dan kata sandi.

Keputusan yang masih terbuka:

- Kebijakan retensi log dan data client.
- Verifikasi ulang angka batas Facebook di dokumentasi Meta.

Usulan fase:

- Fase 1 (MVP): login internal, peran Admin dan Team, penugasan client, pencatatan pengguna pada konten, data client dan koneksi Page serta Instagram lewat OAuth, upload dan validasi untuk Feed foto, carousel, dan Reels dengan cover, penjadwalan di backend dengan kuota harian, edit jadwal, status konten, dan public link read-only.
- Fase 2: modul musik sesuai bagian 5.4, dimulai setelah publish tanpa musik berjalan 100 persen. Story tanpa stiker link untuk Instagram Bisnis dan Facebook Page, notifikasi token expired, retry otomatis, dan riwayat perubahan jadwal.
- Fase 3: Insights, laporan mingguan, dan repurpose dengan crop manual.
- Di luar cakupan: musik dari library Instagram untuk Feed dan Story serta stiker link Story.

## 16. Sumber dokumentasi Meta

Sumber berikut ditemukan lewat pencarian saat penyusunan, belum dibuka dan dibaca penuh. Periksa ulang sebelum pengembangan, karena dokumentasi Meta sering berubah.

- [Content Publishing Instagram](https://developers.facebook.com/documentation/instagram-platform/content-publishing)
- [Referensi IG User Media](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media)
- [Changelog Instagram Platform](https://developers.facebook.com/docs/instagram-platform/changelog)
- [Pages API, posts](https://developers.facebook.com/documentation/pages-api/posts)
- [Facebook Stories API, publikasi Story ke Facebook Page](https://developers.facebook.com/documentation/video-api/page-stories-api)
