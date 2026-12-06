# 07 — Tahapan Perbaikan

**LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA**

| Atribut | Keterangan |
|---|---|
| ID Dokumen | PRJ-01 / Dokumen 07 |
| Tahap | ST-03 — Perbaikan |
| Versi | 1.1 (rencana disetujui 6 Des 2026) |
| Tanggal | 6 Desember 2026 |
| Dasar | `06_Laporan_Test_1.md` (13 TC Fail → 7 temuan TMN) |
| Branch | `qa/e2e-testing` (dari `main@fce5a1d`); satu FIX = satu commit |
| Pelaksana | Asisten AI (Claude Code) atas permintaan pemilik proyek; seluruh perubahan ditinjau pemilik proyek |

> Status FIX hanya bergerak: **Direncanakan → Selesai (siap retest) → Terverifikasi**. Status "Terverifikasi" baru diberikan setelah Test 2 membuktikan seluruh TC terkait Pass (Dokumen 02, ST-03/ST-04).

---

## 1. Keputusan Pemilik Proyek atas Temuan

| Temuan | Keputusan | Tanggal |
|---|---|---|
| TMN-01 (GAP-01, FR-02 kelola akun) | Diimplementasikan di kode | 6 Des 2026 |
| AKUN-005 (Admin dicegah menonaktifkan akun sendiri; *needs-clarification*) | **Bukan kebutuhan** (*change request* CR-02); pengaman tidak dibuat. Risiko yang diterima: bila satu-satunya Admin menonaktifkan akunnya sendiri, pemulihan harus melalui basis data | 6 Des 2026 |
| TMN-02 (GAP-02, FR-06 pengajuan merge) | **Tidak** dibuat di kode; **Use Case diperbarui**: penggabungan varian dilakukan langsung oleh Admin (*change request* CR-01) | 6 Des 2026 |
| TMN-06 (route template) | 13 route dihapus | 6 Des 2026 |
| TMN-07 (escape `%`/`_` di SQLite) | **Tidak diperbaiki**; diterima sebagai batasan lingkungan uji karena PostgreSQL produksi sudah meng-escape | 6 Des 2026 |
| TMN-05, TMN-08, TMN-09 | Diperbaiki di kode | 6 Des 2026 |

## 2. Dasar Urutan Perbaikan

Urutan mengikuti aturan: Critical prioritas tinggi → Major prioritas tinggi → Critical berikutnya → Major berikutnya → Minor → Trivial. Test 1 **tidak menghasilkan temuan Critical**, sehingga urutan dimulai dari Major.

Pertimbangan konflik prioritas:
- Di antara Minor, TMN-05 dan TMN-06 didahulukan daripada FIX dokumen (CR-01) karena mengubah kode yang dipakai pengguna setiap hari.
- Tiga Trivial (TMN-09, TMN-08a, TMN-08b) dikerjakan terakhir. Ketiganya hanya mengubah tampilan, dan integritas data pada TC terkait sudah terbukti benar di Test 1.

## 3. Daftar Perbaikan

| ID FIX | ID TC | Bug | Penyebab | Perbaikan | File Diubah | Urutan | Status |
|---|---|---|---|---|---|---|---|
| FIX-01 | TC-033, TC-034, TC-035, TC-036 | TMN-01 — Admin tidak dapat melihat, mengubah, menonaktifkan, dan mengaktifkan kembali akun (FR-02) | Fitur belum diimplementasikan; hanya ada `GET/POST /signup` | Menambah modul **Daftar Akun** khusus Admin: daftar akun (nama, email, peran, status), ubah nama/email/peran, nonaktifkan, aktifkan kembali. Menu "Akun → Daftar Akun" ditambahkan di sidebar. **Tanpa perubahan skema** (`users.is_active` sudah ada; `RoleMiddleware` sudah me-logout akun nonaktif) | `app/Http/Controllers/UserController.php` (baru), `routes/web.php`, `resources/views/pages/users/index.blade.php` (baru), `resources/views/pages/users/edit.blade.php` (baru), `app/Helpers/MenuHelper.php`, `tests/Feature/UserManagementTest.php` (baru) | 1 | Direncanakan |
| FIX-02 | TC-103 | TMN-05 — Detail penerimaan tidak menampilkan nomor PO bagi Staff Gudang | Nomor PO hanya dirender di tombol "Lihat PO" yang khusus Staff Pembelian (`receipt-show.blade.php:39-44`) | Menampilkan nomor PO sebagai informasi pada ringkasan penerimaan untuk semua peran; tautan ke PO tetap hanya untuk peran yang berhak | `resources/views/pages/stock/receipt-show.blade.php` | 2 | Direncanakan |
| FIX-03 | TC-196 | TMN-06 — 13 route template bawaan dapat diakses semua pengguna login | Route bawaan template belum dibersihkan (`routes/web.php:133-183`) | Menghapus 13 route template. View template dibiarkan (tidak dapat diakses tanpa route) | `routes/web.php` | 3 | Direncanakan |
| FIX-04 | TC-167, TC-037 | TMN-02 — Staff Gudang tidak dapat mengajukan merge; AKUN-005 belum diputuskan | Implementasi sengaja: merge langsung oleh Admin, sedangkan Use Case FR-06 menyebut alur pengajuan; AKUN-005 tidak tercantum di kebutuhan | **Perbaikan dokumen.** CR-01: FR-06 diperbarui menjadi "Admin melakukan penggabungan item duplikat; Staff Gudang memberi masukan di luar sistem", GAP-02 ditutup. CR-02: AKUN-005 dinyatakan bukan kebutuhan. TC-167 dan TC-037 tidak lagi mewakili kebutuhan dan dinyatakan **dibatalkan oleh CR** pada Test 2 (langkahnya tidak diubah) | `docs/01_Proposal_Project_Charter.md` (Lampiran A), `docs/04_Test_Scenario.md` (MRG-010, AKUN-005), dokumen Use Case tim (`M06c_UseCase`) diperbarui tim | 4 | Direncanakan |
| FIX-05 | TC-001 | TMN-09 — Pesan "Berhasil login." tidak tampil | Halaman dashboard tidak merender `session('success')` | Menampilkan pesan flash sukses/galat di halaman dashboard | `resources/views/pages/dashboard/ecommerce.blade.php` | 5 | Direncanakan |
| FIX-06 | TC-118 | TMN-08a — Pesan "Transaksi ini sudah dibatalkan." tidak tampil | Galat `cancel_reason` hanya dirender di dalam modal pembatalan, sedangkan modal tidak dirender untuk transaksi berstatus batal | Menampilkan galat `cancel_reason` di area pesan halaman detail, di luar modal | `resources/views/pages/sales/detail.blade.php` | 6 | Direncanakan |
| FIX-07 | TC-142, TC-143 | TMN-08b — Pesan server reorder point tidak tampil | `rowMessage()` mendahulukan pesan generik antarmuka daripada pesan server (`r.err`) | Mendahulukan pesan server (`r.err`) bila ada, pesan generik dipakai bila belum ada pesan server | `resources/views/pages/reorder/index.blade.php` | 7 | Direncanakan |

## 4. Temuan yang Tidak Diperbaiki

| Temuan | TC | Alasan | Konsekuensi di Test 2 |
|---|---|---|---|
| TMN-07 | TC-047 | Khusus SQLite; PostgreSQL produksi sudah meng-escape `%`/`_` (`SqlHelper.php:13-28`). Perbaikan untuk SQLite memerlukan perubahan kueri di banyak controller demi basis data yang tidak dipakai produksi | TC-047 tetap dijalankan dan diperkirakan **Fail**; dicatat sebagai risiko yang diterima |

## 5. Prosedur Perbaikan

| Langkah | Kegiatan |
|---|---|
| 1 | Memasang Laravel Boost sesuai `CLAUDE.md` sebelum perubahan kode pertama (`composer require laravel/boost --dev`, `php artisan boost:install`) |
| 2 | Mengerjakan FIX sesuai urutan; satu FIX satu commit dengan pesan `FIX-nn: …` |
| 3 | Setelah setiap FIX kode: menjalankan PHPUnit bawaan (pemeriksaan regresi) |
| 4 | Setelah perubahan Blade/CSS/JS: `npm run build` |
| 5 | Menyesuaikan *selector* script Playwright bila antarmuka baru (FIX-01) memerlukannya, **tanpa mengubah Langkah dan Hasil yang Diharapkan** di dokumen 05 |
| 6 | Mencatat file yang benar-benar diubah dan hash commit di tabel ini |
| 7 | Tidak menghapus histori transaksi, tidak mengubah konfigurasi produksi, tidak mengubah skema basis data |
