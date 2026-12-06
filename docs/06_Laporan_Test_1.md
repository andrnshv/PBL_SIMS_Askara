# 06 — Laporan Test 1 (Pengujian Awal)

**LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA**

| Atribut | Keterangan |
|---|---|
| ID Dokumen | PRJ-01 / Dokumen 06 |
| Tahap | ST-02 — Test 1 |
| Tanggal eksekusi | 6 Desember 2026, 17.37–17.53 WIB (durasi 16 menit 18 detik) |
| Versi kode | `main@fce5a1d` tanpa perubahan kode aplikasi |
| Lingkungan | Windows 11, PHP 8.3.30, Laravel 13.36.0, Node 24.21.0, `@playwright/test` 1.56.1 (Chromium), SQLite `database/e2e.sqlite`, `APP_ENV=e2e` |
| Acuan | `05_Test_Case.md` v1.1 (202 test case) |
| Bukti | `docs/evidence/test-1/` |

> Seluruh angka, hasil aktual, dan bukti di dokumen ini berasal dari eksekusi nyata. Tidak ada status yang ditetapkan tanpa dijalankan.

---

## 1. Persiapan dan Kriteria Masuk

| ID | Kriteria Masuk | Status | Bukti |
|---|---|---|---|
| EN-01 | Dokumen 01–05 disetujui | Terpenuhi | Persetujuan tiap tahap |
| EN-02 | Aplikasi berjalan di `http://127.0.0.1:8010` dengan `APP_ENV=e2e` + SQLite | Terpenuhi | `php artisan about --env=e2e`; folder QA tanpa `.env`; pengaman `tests/e2e/lib/env.js` |
| EN-03 | Akun lima kondisi + akun khusus tersedia | Terpenuhi | `E2eSeeder` (9 akun); global setup membuktikan server memakai DB yang sama (akun baru dapat login) |
| EN-04 | Playwright terpasang, smoke test lulus | Terpenuhi | `@playwright/test` 1.56.1 + Chromium; uji coba suite |
| EN-05 | PHPUnit bawaan lulus sebagai baseline | Terpenuhi | **57/57 lulus, 319 assertion** — `docs/evidence/test-1/phpunit-baseline.txt` |

### 1.1 Prosedur Eksekusi

1. Global setup memeriksa pengaman lingkungan (`.env.e2e` wajib SQLite, tanpa kata "supabase", tanpa `.env` di folder QA).
2. Basis data uji di-reset: `migrate:fresh` + `E2eSeeder` + `cache:clear` (DU-01).
3. 19 berkas spesifikasi dijalankan berurutan oleh satu *worker* sesuai urutan scope dan tabel ketergantungan (dokumen 05 §3.3).
4. Untuk TC-200 s.d. TC-202, spesifikasi menyalakan dua instance server tambahan (port 8011, 8012) sesuai PK-02 v1.1 dan mematikannya setelah selesai.
5. Hasil diringkas oleh `tests/e2e/tools/summarize.mjs`.

### 1.2 Catatan Eksekusi

| No | Catatan |
|---|---|
| 1 | Sebelum Test 1 resmi, suite dijalankan sebagai **uji coba** untuk membersihkan kesalahan *script* (selector, dialog `confirm()`, blok `<details>`). Kegagalan yang disebabkan *script* diperbaiki di *script*; kegagalan aplikasi dibiarkan apa adanya (Dokumen 02, ST-02.5). Artefak uji coba tidak dipakai sebagai bukti. |
| 2 | Test 1 resmi dieksekusi **dua kali**. Eksekusi pertama memakai opsi `--reporter=list` yang tanpa sengaja menggantikan reporter JSON/HTML, sehingga hanya log konsol yang tersimpan (`console-run1.log`). Eksekusi kedua (yang dilaporkan di sini) menghasilkan bukti lengkap. **Hasil kedua eksekusi identik**: 189 Pass, 13 Fail, 0 Not Run, dengan daftar TC gagal yang sama. |
| 3 | Pada TC-016, TC-126, TC-127, dan TC-163, antarmuka lebih dahulu mencegah pengiriman data tidak valid (validasi peramban / tombol nonaktif). *Script* mencatat hal ini sebagai anotasi lalu mengirim formulir agar validasi **server** ikut teruji. Kedua lapis validasi bekerja. |

## 2. Rekap Hasil

### 2.1 Rekap Keseluruhan

| Status | Jumlah | Persentase |
|---|---:|---:|
| Pass | 189 | 93,56% |
| Fail | 13 | 6,44% |
| Not Run | 0 | 0,00% |
| **Total** | **202** | **100%** |

Persentase dihitung terhadap seluruh 202 test case.

### 2.2 Rekap per Prioritas

| Prioritas | Total | Pass | Fail | Not Run | % Pass |
|---|---:|---:|---:|---:|---:|
| P0 | 75 | 69 | 6 | 0 | 92.0% |
| P1 | 92 | 90 | 2 | 0 | 97.8% |
| P2 | 35 | 30 | 5 | 0 | 85.7% |

### 2.3 Rekap per Modul

| Modul | Total | Pass | Fail | Not Run | % Pass |
|---|---:|---:|---:|---:|---:|
| SC-01 Autentikasi | 19 | 18 | 1 | 0 | 94.7% |
| SC-02 Hak akses | 13 | 13 | 0 | 0 | 100.0% |
| SC-03 Manajemen akun (gap) | 5 | 0 | 5 | 0 | 0.0% |
| SC-04 Produk | 11 | 10 | 1 | 0 | 90.9% |
| SC-05 Varian | 12 | 12 | 0 | 0 | 100.0% |
| SC-06 Supplier | 9 | 9 | 0 | 0 | 100.0% |
| SC-07 Purchase Order | 17 | 17 | 0 | 0 | 100.0% |
| SC-08 Stok masuk | 17 | 16 | 1 | 0 | 94.1% |
| SC-09 Penjualan | 17 | 16 | 1 | 0 | 94.1% |
| SC-10 Opname | 11 | 11 | 0 | 0 | 100.0% |
| SC-11 Stok & riwayat | 7 | 7 | 0 | 0 | 100.0% |
| SC-12 Reorder point | 7 | 5 | 2 | 0 | 71.4% |
| SC-13 Notifikasi | 5 | 5 | 0 | 0 | 100.0% |
| SC-14 Rename | 7 | 7 | 0 | 0 | 100.0% |
| SC-15 Merge | 10 | 9 | 1 | 0 | 90.0% |
| SC-16 Migrasi Accurate | 13 | 13 | 0 | 0 | 100.0% |
| SC-17 Dashboard | 4 | 4 | 0 | 0 | 100.0% |
| SC-18 Ekspor PDF | 6 | 6 | 0 | 0 | 100.0% |
| SC-19–21 Profil, bahasa, template | 6 | 5 | 1 | 0 | 83.3% |
| SC-22 Integrasi | 3 | 3 | 0 | 0 | 100.0% |
| SC-23 Concurrency | 3 | 3 | 0 | 0 | 100.0% |

### 2.4 Rekap per Severity dan Jenis Temuan (TC Fail)

| Severity | Jumlah TC | TC |
|---|---:|---|
| Critical | 0 | — |
| Major | 4 | TC-033, TC-034, TC-035, TC-036 |
| Minor | 5 | TC-037, TC-047, TC-103, TC-167, TC-196 |
| Trivial | 4 | TC-001, TC-118, TC-142, TC-143 |

| Jenis | Jumlah TC | TC |
|---|---:|---|
| Gap kebutuhan | 6 | TC-033 s.d. TC-037 (FR-02), TC-167 (FR-06) |
| Defect | 7 | TC-001, TC-047, TC-103, TC-118, TC-142, TC-143, TC-196 |

## 3. Daftar Temuan

Satu temuan dapat menyebabkan lebih dari satu TC gagal. Temuan diberi ID `TMN-nn` dan akan dirujuk oleh ID FIX pada dokumen 07.

| ID | Temuan | Jenis | Severity | Prioritas Perbaikan | TC Terkait | Bukti Utama |
|---|---|---|---|---|---|---|
| TMN-01 | Tidak ada fitur daftar, ubah, nonaktifkan, dan aktifkan kembali akun pengguna. Admin tidak dapat mencabut akses pegawai yang keluar tanpa mengubah basis data langsung | Gap kebutuhan (FR-02, GAP-01) | Major | Tinggi | TC-033 s.d. TC-037 | `artifacts/03-akun-*/test-failed-1.png` |
| TMN-02 | Staff Gudang tidak dapat mengajukan penggabungan varian; merge langsung oleh Admin tanpa alur pengajuan/persetujuan | Gap kebutuhan (FR-06, GAP-02) — *needs-clarification* | Minor | Sedang (menunggu keputusan tim) | TC-167 | `artifacts/10-rename-merge-TC-167-*/test-failed-1.png` |
| TMN-05 | Detail penerimaan barang tidak menampilkan nomor PO bagi Staff Gudang (`receipt-show.blade.php:39-44`), padahal penerimaan berasal dari PO | Defect | Minor | Sedang | TC-103 | `artifacts/07-stock-in-TC-103-*/test-failed-1.png` |
| TMN-06 | 13 route halaman bawaan template (`routes/web.php:133-183`) masih terbuka untuk semua pengguna login | Defect (kebersihan/keamanan) | Minor | Sedang | TC-196 | `results.json`, anotasi TC-196 |
| TMN-07 | Pencarian dengan `%` atau `_` menampilkan seluruh produk karena `SqlHelper::likePattern()` tidak meng-escape pada SQLite. **Khusus SQLite**; pada PostgreSQL produksi karakter tersebut di-escape | Defect (lingkungan) | Minor | Rendah | TC-047 | `artifacts/04-products-TC-047-*/test-failed-1.png` |
| TMN-08 | Pesan galat dari server tidak tampil: (a) pembatalan ulang transaksi — galat hanya dirender di modal yang tidak muncul untuk transaksi batal; (b) reorder point — `rowMessage()` mengganti pesan server dengan teks generik. **Penolakan di server dan integritas data tetap benar** | Defect (tampilan) | Trivial | Rendah | TC-118, TC-142, TC-143 | `results.json` (assertion) |
| TMN-09 | Pesan sukses "Berhasil login." tidak pernah tampil karena dashboard/layout tidak merender `session('success')` | Defect (tampilan) | Trivial | Rendah | TC-001 | `artifacts/01-auth-TC-001-*/test-failed-1.png` |

> ID TMN-03 dan TMN-04 dicadangkan untuk GAP-03 (aktor reorder point) yang ternyata **tidak** menghasilkan kegagalan: TC-145 membuktikan Admin dapat mengatur reorder point sesuai Use Case FR-07. GAP-03 hanya berupa hak tambahan Staff Pembelian dan dicatat sebagai bahan klarifikasi, bukan temuan.

## 4. Observasi (Bukan Kegagalan)

| ID | Observasi | TC | Keterangan |
|---|---|---|---|
| OBS-01 | Pada uji transaksi bersamaan, satu dari dua permintaan pembatalan mengembalikan **HTTP 500** dengan galat `SQLSTATE[HY000]: General error: 5 database is locked`. Data tetap benar (stok kembali satu kali, satu `sale_cancel`), sehingga TC lulus | TC-201 | Perilaku penguncian SQLite (BT-01, BT-05). Perlu diuji ulang di PostgreSQL; pengguna yang permintaannya gagal melihat halaman galat, bukan pesan yang jelas |
| OBS-02 | Waktu muat dashboard: **1.068 ms, 482 ms, 479 ms** (< 3.000 ms) | TC-184 | NFR-04 terpenuhi di lingkungan lokal |
| OBS-03 | Halaman masuk hanya menampilkan galat pertama (`$errors->first()`) | TC-005 | Bukan pelanggaran Expected; masukan UX |
| OBS-04 | Penerima email "[Stok Habis]": admin, gudang, pembelian, serta akun aktif lain berperan sama yang dibuat selama pengujian; akun nonaktif dan Staff Penjualan tidak menerima | TC-147 | Sesuai `StockAlertService.php:126-133` |
| OBS-05 | Invarian stok: **103 varian** diperiksa; `current_stock` = Σ `qty_change` untuk semuanya dan tidak ada stok negatif | TC-199 | Bukti kuat integritas data lintas modul (NFR-02) |
| OBS-06 | Beberapa temuan audit kode sebelumnya (`Laporan_Testing_dan_Audit_SIMS_Askara.pdf`) **tidak terbukti** pada `fce5a1d`, antara lain: impor `0.500` menjadi 500 (TC-172/173 Pass), harga pokok rusak saat merge/void (TC-099, TC-159 Pass), pembatalan setelah merge (TC-120 Pass), rate limit login (TC-007 Pass), `SetLocale` tidak terdaftar (TC-194 Pass) | — | Temuan lama hanya dilaporkan bila terbukti (PR-05) |

## 5. Hasil per Test Case

Kolom *Bukti* merujuk ke `docs/evidence/test-1/`. `results.json` dan `report/` (laporan HTML Playwright, dapat dibuka dengan `npx playwright show-report docs/evidence/test-1/report`) memuat langkah, durasi, galat, dan trace setiap TC. TC lapis [API] yang gagal tidak memiliki tangkapan layar; buktinya adalah pesan assertion dan respons yang tercatat.

| ID TC | ID TS | Prioritas | Hasil Aktual | Status | Severity | Prioritas Perbaikan | Bukti |
|---|---|---|---|---|---|---|---|
| TC-001 | TS-01 | P0 | Login berhasil dan mendarat di `/` dengan nama "Admin E2E"; `last_login_at` terisi. Pesan "Berhasil login." **tidak tampil**: dashboard dan layout tidak merender `session('success')` (flash dari `AuthController.php:43` hilang) | **Fail** | Trivial | Rendah | `artifacts/01-auth-TC-001-AUTH-001-Admin-login-mendarat-di-dashboard/test-failed-1.png` |
| TC-002 | TS-01 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-003 | TS-02 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-004 | TS-02 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-005 | TS-02 | P1 | Sesuai Hasil yang Diharapkan (catatan: Halaman masuk hanya menampilkan $errors->first() (signin.blade.php:28).) | Pass | — | — | results.json; report/ |
| TC-006 | TS-02 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-007 | TS-03 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-008 | TS-04 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-009 | TS-04 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-010 | TS-05 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-011 | TS-05 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-012 | TS-06 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-013 | TS-06 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-014 | TS-07 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-015 | TS-08 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-016 | TS-08 | P1 | Sesuai Hasil yang Diharapkan (validasi peramban: password: Please lengthen this text to 8 characters or more (you are currently using 7 characters). / password_confirmation: Please lengthen this text to 8 chara) | Pass | — | — | results.json; report/ |
| TC-017 | TS-08 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-018 | TS-08 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-019 | TS-09 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-020 | TS-10 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-021 | TS-10 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-022 | TS-10 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-023 | TS-10 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-024 | TS-10 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-025 | TS-11 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-026 | TS-12 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-027 | TS-12 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-028 | TS-12 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-029 | TS-13 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-030 | TS-13 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-031 | TS-13 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-032 | TS-13 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-033 | TS-14 | P0 | Menu sidebar Admin hanya memuat "Tambah Akun"; **tidak ada halaman daftar/kelola akun** | **Fail** | Major | Tinggi | `artifacts/03-akun-TC-033-AKUN-001-Ad-1cfa2-un-beserta-peran-dan-status/test-failed-1.png` |
| TC-034 | TS-14 | P0 | Tidak dapat dijalankan sampai selesai karena halaman kelola akun tidak tersedia; nama, email, dan peran akun tidak dapat diubah melalui aplikasi | **Fail** | Major | Tinggi | `artifacts/03-akun-TC-034-AKUN-002-Ad-bf40c-h-nama-email-dan-peran-akun/test-failed-1.png` |
| TC-035 | TS-15 | P0 | Tidak ada aksi menonaktifkan akun; akun pegawai yang keluar tidak dapat dicabut aksesnya melalui aplikasi (kolom `is_active` dan penolakan di `RoleMiddleware` sudah ada) | **Fail** | Major | Tinggi | `artifacts/03-akun-TC-035-AKUN-003-Ad-28225--sehingga-tidak-dapat-login/test-failed-1.png` |
| TC-036 | TS-15 | P0 | Tidak ada aksi mengaktifkan kembali akun | **Fail** | Major | Tinggi | `artifacts/03-akun-TC-036-AKUN-004-Admin-mengaktifkan-kembali-akun/test-failed-1.png` |
| TC-037 | TS-15 | P1 | Tidak dapat diuji karena fitur kelola akun belum ada *(needs-clarification)* | **Fail** | Minor | Sedang | `artifacts/03-akun-TC-037-AKUN-005-Ad-94e48-nonaktifkan-akunnya-sendiri/test-failed-1.png` |
| TC-038 | TS-16 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-039 | TS-17 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-040 | TS-17 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-041 | TS-17 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-042 | TS-18 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-043 | TS-18 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-044 | TS-19 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-045 | TS-19 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-046 | TS-20 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-047 | TS-20 | P2 | Kata kunci `%` dan `_` menampilkan seluruh 12 produk berawalan TC (seharusnya 0). `SqlHelper::likePattern()` sengaja tidak meng-escape pada SQLite (`SqlHelper.php:21-24`); pada PostgreSQL wildcard di-escape, sehingga temuan ini **khusus lingkungan SQLite** | **Fail** | Minor | Rendah | `artifacts/04-products-TC-047-PRD-010-b175a--menampilkan-seluruh-produk/test-failed-1.png` |
| TC-048 | TS-21 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-049 | TS-22 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-050 | TS-23 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-051 | TS-23 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-052 | TS-23 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-053 | TS-23 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-054 | TS-23 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-055 | TS-24 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-056 | TS-24 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-057 | TS-25 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-058 | TS-25 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-059 | TS-25 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-060 | TS-26 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-061 | TS-27 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-062 | TS-27 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-063 | TS-28 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-064 | TS-28 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-065 | TS-29 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-066 | TS-29 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-067 | TS-29 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-068 | TS-29 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-069 | TS-30 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-070 | TS-31 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-071 | TS-31 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-072 | TS-32 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-073 | TS-32 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-074 | TS-32 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-075 | TS-32 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-076 | TS-32 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-077 | TS-32 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-078 | TS-33 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-079 | TS-33 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-080 | TS-34 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-081 | TS-34 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-082 | TS-35 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-083 | TS-35 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-084 | TS-35 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-085 | TS-36 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-086 | TS-37 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-087 | TS-38 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-088 | TS-39 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-089 | TS-39 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-090 | TS-39 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-091 | TS-40 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-092 | TS-40 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-093 | TS-40 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-094 | TS-41 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-095 | TS-41 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-096 | TS-41 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-097 | TS-42 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-098 | TS-42 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-099 | TS-42 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-100 | TS-43 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-101 | TS-43 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-102 | TS-43 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-103 | TS-44 | P2 | Pencarian nomor `IN-` dan nama supplier berhasil; detail menampilkan supplier, varian, jumlah (+4), harga beli. **Nomor PO tidak tampil** bagi Staff Gudang: nomor PO hanya ada di tombol "Lihat PO" yang khusus Staff Pembelian (`receipt-show.blade.php:39-44`) | **Fail** | Minor | Sedang | `artifacts/07-stock-in-TC-103-RCV-017-a7c80-arian-dan-detail-penerimaan/test-failed-1.png` |
| TC-104 | TS-45 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-105 | TS-45 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-106 | TS-46 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-107 | TS-46 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-108 | TS-46 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-109 | TS-46 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-110 | TS-46 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-111 | TS-46 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-112 | TS-47 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-113 | TS-48 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-114 | TS-48 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-115 | TS-49 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-116 | TS-50 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-117 | TS-50 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-118 | TS-50 | P0 | Server menolak pembatalan kedua: stok tetap 10 dan hanya ada satu `sale_cancel`. Namun **pesan "Transaksi ini sudah dibatalkan." tidak tampil** karena galat `cancel_reason` hanya dirender di dalam modal pembatalan yang tidak muncul untuk transaksi berstatus batal | **Fail** | Trivial | Rendah | results.json (galat assertion); report/ |
| TC-119 | TS-50 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-120 | TS-51 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-121 | TS-52 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-122 | TS-52 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-123 | TS-52 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-124 | TS-53 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-125 | TS-53 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-126 | TS-54 | P0 | Sesuai Hasil yang Diharapkan (validasi antarmuka: Tombol finish dinonaktifkan oleh antarmuka; formulir dikirim langsung agar validasi server teruji.) | Pass | — | — | results.json; report/ |
| TC-127 | TS-54 | P0 | Sesuai Hasil yang Diharapkan (validasi antarmuka: Tombol finish dinonaktifkan oleh antarmuka; formulir dikirim langsung agar validasi server teruji.) | Pass | — | — | results.json; report/ |
| TC-128 | TS-54 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-129 | TS-55 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-130 | TS-56 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-131 | TS-56 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-132 | TS-57 | P1 | Sesuai Hasil yang Diharapkan (DB: tersedia=14, menipis=22, habis=39) | Pass | — | — | results.json; report/ |
| TC-133 | TS-57 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-134 | TS-57 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-135 | TS-58 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-136 | TS-58 | P1 | Sesuai Hasil yang Diharapkan (hitungan: semua=4, masuk=2, keluar=1, penyesuaian=1) | Pass | — | — | results.json; report/ |
| TC-137 | TS-58 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-138 | TS-58 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-139 | TS-59 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-140 | TS-59 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-141 | TS-60 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-142 | TS-60 | P2 | Nilai −1 dan 2.5 ditolak, reorder point tetap 12, banner "Perubahan belum tersimpan." tampil. **Pesan server tidak tampil**; antarmuka menggantinya dengan "Isi dengan bilangan bulat 0–1.000.000." (`reorder/index.blade.php:397-403`) | **Fail** | Trivial | Rendah | results.json (galat assertion); report/ |
| TC-143 | TS-60 | P2 | 1.000.000 tersimpan; 1.000.001 ditolak dan nilai tetap. **Pesan "Reorder point terlalu besar." tidak tampil** (diganti pesan generik antarmuka) | **Fail** | Trivial | Rendah | results.json (galat assertion); report/ |
| TC-144 | TS-60 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-145 | TS-60 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-146 | TS-61 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-147 | TS-61 | P1 | Sesuai Hasil yang Diharapkan (penerima: admin@test.com, gudang@test.com, ratelimit@test.com, korban@test.com, tc014@test.com, tc016@test.com, pembelian@test.com) | Pass | — | — | results.json; report/ |
| TC-148 | TS-62 | P1 | Sesuai Hasil yang Diharapkan (penerima: admin@test.com, pembelian@test.com) | Pass | — | — | results.json; report/ |
| TC-149 | TS-62 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-150 | TS-63 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-151 | TS-64 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-152 | TS-65 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-153 | TS-65 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-154 | TS-66 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-155 | TS-66 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-156 | TS-66 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-157 | TS-66 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-158 | TS-67 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-159 | TS-67 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-160 | TS-68 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-161 | TS-68 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-162 | TS-69 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-163 | TS-69 | P0 | Sesuai Hasil yang Diharapkan (validasi antarmuka: Tombol "Gabungkan Varian" dinonaktifkan antarmuka; formulir dikirim langsung agar validasi server teruji.) | Pass | — | — | results.json; report/ |
| TC-164 | TS-69 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-165 | TS-69 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-166 | TS-69 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-167 | TS-70 | P1 | Halaman detail produk bagi Staff Gudang **tidak memiliki aksi pengajuan penggabungan**; halaman merge 403 bagi Gudang (alur Use Case FR-06 belum ada) | **Fail** | Minor | Sedang | `artifacts/10-rename-merge-TC-167-MRG-bce94-an-Admin-menyetujui-GAP-02-/test-failed-1.png` |
| TC-168 | TS-71 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-169 | TS-71 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-170 | TS-72 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-171 | TS-72 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-172 | TS-72 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-173 | TS-72 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-174 | TS-73 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-175 | TS-73 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-176 | TS-73 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-177 | TS-73 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-178 | TS-74 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-179 | TS-74 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-180 | TS-75 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-181 | TS-76 | P1 | Sesuai Hasil yang Diharapkan (nilai DB: {"total produk aktif":81,"total stok":240,"menipis":23,"habis":45,"item tergabung":6,"operasi merge":6,"total PO":20}) | Pass | — | — | results.json; report/ |
| TC-182 | TS-76 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-183 | TS-77 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-184 | TS-78 | P1 | Sesuai Hasil yang Diharapkan (waktu muat (ms): 1068, 482, 479) | Pass | — | — | results.json; report/ |
| TC-185 | TS-79 | P1 | Sesuai Hasil yang Diharapkan (catatan: Transaksi hari ini: 17 (PDF membatasi detail 50 baris).) | Pass | — | — | results.json; report/ |
| TC-186 | TS-80 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-187 | TS-81 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-188 | TS-82 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-189 | TS-82 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-190 | TS-83 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-191 | TS-84 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-192 | TS-84 | P1 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-193 | TS-84 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-194 | TS-85 | P2 | Sesuai Hasil yang Diharapkan (hasil: {"en":{"lang":"en","dir":"ltr"},"de":{"lang":"de","dir":"ltr"},"ar":{"lang":"ar","dir":"rtl"}}) | Pass | — | — | results.json; report/ |
| TC-195 | TS-85 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-196 | TS-86 | P2 | **Seluruh 13 route template** (`/calendar`, `/form-elements`, `/basic-tables`, `/blank`, `/error-404`, `/line-chart`, `/bar-chart`, `/alerts`, `/avatars`, `/badge`, `/buttons`, `/image`, `/videos`) mengembalikan 200 untuk Staff Penjualan dan Admin | **Fail** | Minor | Sedang | results.json (galat assertion); report/ |
| TC-197 | TS-87 | P0 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-198 | TS-88 | P2 | Sesuai Hasil yang Diharapkan | Pass | — | — | results.json; report/ |
| TC-199 | TS-89 | P0 | Sesuai Hasil yang Diharapkan (cakupan: 103 varian diperiksa) | Pass | — | — | results.json; report/ |
| TC-200 | TS-90 | P0 | Sesuai Hasil yang Diharapkan (status HTTP paralel: 302, 302) | Pass | — | — | results.json; report/ |
| TC-201 | TS-91 | P1 | Sesuai Hasil yang Diharapkan (status HTTP paralel: 500, 302) | Pass | — | — | results.json; report/ |
| TC-202 | TS-92 | P1 | Sesuai Hasil yang Diharapkan (status HTTP paralel: 302, 302) | Pass | — | — | results.json; report/ |

## 6. Evaluasi terhadap Kriteria Keluar (Sementara)

| ID | Kriteria | Status setelah Test 1 |
|---|---|---|
| EX-01 | Setiap FR-01 s.d. FR-16 memiliki test scenario | Terpenuhi (dokumen 04 §6) |
| EX-02 | 100% TC P0 dieksekusi | Terpenuhi — 75/75 dieksekusi |
| EX-03 | Tidak ada bug Critical terbuka | Terpenuhi pada Test 1 — 0 temuan Critical |
| EX-04 | Persentase Pass Test 2 ≥ 95% | Belum dapat dinilai (Test 1: 93,56%) |
| EX-05 | PHPUnit tetap lulus setelah perbaikan | Belum dapat dinilai (baseline 57/57) |
| EX-06 | Dashboard < 3 detik | Terpenuhi di lingkungan lokal (OBS-02) |
| EX-07 | UAT dilaksanakan | Belum — dijadwalkan ST-05 |
| EX-08 | Traceability lengkap | Belum — disusun ST-06 |

## 7. Keterbatasan Test 1

| ID | Keterbatasan |
|---|---|
| BT-01 | Pengujian memakai SQLite; TMN-07 dan OBS-01 merupakan perilaku khusus SQLite |
| BT-02 | Unggah foto varian tidak diuji (VAR-013 *deferred*) |
| BT-03 | Email diverifikasi melalui log |
| BT-04/05 | Kinerja dan concurrency hanya diukur di mesin lokal dengan beban minimal |
| BT-06 | Hanya Chromium desktop |
| UAT | Belum dilakukan pada Test 1 — pengujian awal difokuskan pada pengujian teknis internal dan identifikasi bug |
