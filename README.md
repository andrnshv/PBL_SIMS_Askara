# SIMS Askara

Sistem Informasi Manajemen Stok dan Penjualan untuk PT Askara Mulia Sejahtera. Aplikasi web ini mencatat stok per varian produk, penjualan, pembelian, dan penerimaan barang di satu tempat, lengkap dengan riwayat setiap perubahan stok.

Proyek PBL Kelompok 5, Kelas SIB-3G, D4 Sistem Informasi Bisnis, Politeknik Negeri Malang, 2026.

## Fitur

- **Produk dan varian:** kelola data, ubah nama dengan riwayat, dan gabungkan varian ganda.
- **Penjualan:** transaksi dengan pajak dan pembulatan, riwayat, serta pembatalan yang mengembalikan stok.
- **Pembelian:** supplier, purchase order, dan penerimaan barang (penuh atau sebagian).
- **Stok:** daftar stok, riwayat pergerakan, stok opname, dan batas pemesanan ulang (reorder point).
- **Notifikasi email:** stok habis, perlu dipesan ulang, dan stok masuk.
- **Laporan PDF:** penjualan, pergerakan stok, opname, purchase order, dan bukti penerimaan.
- **Migrasi Accurate:** impor CSV, pemetaan ke varian, dan verifikasi.
- **Akun:** empat peran dengan hak akses berbeda.

## Teknologi

Laravel 13 (PHP 8.3), Blade, Alpine.js, Tailwind CSS 4, Vite, PostgreSQL dan Storage di Supabase, Resend, DomPDF, PHPUnit, dan Playwright.

## Menjalankan di komputer sendiri

Cara ini memakai SQLite, jadi tidak memerlukan akun Supabase atau Resend.

**Yang dibutuhkan:** Git, PHP 8.3 atau lebih baru (dengan ekstensi `pdo_sqlite`, `mbstring`, `dom`, dan `gd`), Composer 2, dan Node.js 22.

1. Unduh kode dan masuk ke foldernya.

   ```java
   git clone https://github.com/andrnshv/PBL_SIMS_Askara.git
   cd PBL_SIMS_Askara
   ```

   Untuk versi yang dikumpulkan pada Milestone 3, jalankan juga `git checkout milestone-3`.

2. Pasang dependensi, buat `.env`, siapkan basis data, dan bangun tampilan.

   ```bash
   composer setup
   ```

3. Buat akun uji.

   ```bash
   php artisan db:seed --class=E2eSeeder --env=e2e
   ```

4. Jalankan aplikasi, lalu buka <http://localhost:8000>.

   ```bash
   php artisan serve
   ```

Basis data awal belum berisi produk. Masuk sebagai Admin untuk menambah produk dan varian, lalu catat stok lewat menu stok masuk.

> `composer setup` menjalankan migration ke basis data yang tertulis di `.env`. Jika `.env` sudah ada dan mengarah ke Supabase, jangan jalankan perintah ini.

## Akun uji

Akun berikut hanya ada di basis data lokal yang dibuat pada langkah 3. Kata sandi semuanya `password123`.

| Peran | Email | Akses utama |
|---|---|---|
| Admin | `admin@test.com` | Semua fitur, termasuk produk, penggabungan varian, dan akun |
| Staff Gudang | `gudang@test.com` | Stok masuk, stok opname, ubah nama produk, migrasi Accurate |
| Staff Penjualan | `penjualan@test.com` | Transaksi, riwayat, dan pembatalan penjualan |
| Staff Pembelian | `pembelian@test.com` | Supplier, purchase order, penerimaan barang, reorder point |

Seeder menolak berjalan pada basis data selain SQLite, sehingga akun uji ini tidak bisa masuk ke basis data Supabase.

## Memakai Supabase dan Resend

Isi nilai berikut di `.env`. Penjelasan tiap baris ada di `.env.example`.

| Kebutuhan | Variabel |
|---|---|
| Basis data PostgreSQL | `DB_CONNECTION=pgsql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSLMODE` |
| Foto varian | `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_BUCKET` |
| Email | `MAIL_MAILER=resend`, `RESEND_API_KEY`, `MAIL_FROM_ADDRESS` |

PHP juga memerlukan ekstensi `pdo_pgsql`. Jalankan `php artisan migrate` hanya untuk basis data baru yang masih kosong.

## Pengujian

```bash
php artisan test
```

Tes ini memakai SQLite di memori, jadi tidak menyentuh basis data di `.env`. Skenario Playwright ada di `tests/e2e`, sedangkan dokumen dan bukti pengujiannya ada di `docs`.

## Struktur folder

| Folder | Isi |
|---|---|
| `app/Http/Controllers` | Alur tiap modul |
| `app/Support` | Impor Accurate, notifikasi stok, dan Supabase Storage |
| `database` | Migration dan seeder |
| `resources/views` | Halaman, komponen, email, dan templat PDF |
| `routes/web.php` | Alamat halaman dan hak akses per peran |
| `tests` | Tes PHPUnit dan Playwright |
| `docs` | Dokumen dan bukti pengujian |

## Tim

Andrian Sheva Azhar Faizal, Anindya Naura Putri Azzahra, Muchammad Nabil Haykal Widarto, Nafilah Firyal Hana, dan Narendra Daniswara Alamsyah.
