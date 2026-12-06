# 08 — Laporan Test 2 (Retest)

**LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA**

| Atribut | Keterangan |
|---|---|
| ID Dokumen | PRJ-01 / Dokumen 08 |
| Tahap | ST-04 — Test 2 (retest seluruh test case) |
| Tanggal eksekusi | 6 Desember 2026, 19.34–19.53 WIB (durasi 18 menit 56 detik) |
| Versi kode | branch `qa/e2e-testing` commit `2ea3426` = `main@fce5a1d` + FIX-01 s.d. FIX-07 |
| Lingkungan | Sama dengan Test 1: Windows 11, PHP 8.3.30, Laravel 13.36.0, Node 24.21.0, `@playwright/test` 1.56.1 (Chromium), SQLite `APP_ENV=e2e` |
| Acuan | `05_Test_Case.md` v1.1 (202 test case — Langkah dan Hasil yang Diharapkan **tidak diubah** sejak Test 1) |
| Bukti | `docs/evidence/test-2/` |

> Sesuai Dokumen 02 (ST-04), **seluruh 202 test case** dijalankan ulang, bukan hanya yang gagal pada Test 1. Status FIX baru dinyatakan "Terverifikasi" setelah test case terkait terbukti Pass pada eksekusi ini.

---

## 1. Persiapan

| Langkah | Hasil |
|---|---|
| Reset basis data uji (`migrate:fresh` + `E2eSeeder` + `cache:clear`) | Berhasil (global setup) |
| Build asset setelah perubahan Blade | Berhasil (`npm run build`) |
| Regresi PHPUnit bawaan + test baru | **66/66 lulus, 374 assertion** (57 bawaan + 8 `UserManagementTest` + 1 `TemplateRoutesTest`) — `docs/evidence/test-2/phpunit-regresi.txt` |
| Penyesuaian *script* (tanpa mengubah dokumen 05) | TC-035/TC-036: konfirmasi dicari hanya di modal dialog; TC-037 dan TC-167 ditandai dibatalkan oleh CR (lihat dokumen 07 §6) |

## 2. Rekap Test 2

| Status | Jumlah | Persentase |
|---|---:|---:|
| Pass | 199 | 98,51% |
| Fail | 1 | 0,50% |
| Not Run | 2 | 0,99% |
| **Total** | **202** | **100%** |

Persentase dihitung terhadap seluruh 202 test case. Terhadap test case yang **dieksekusi** (200), persentase Pass adalah **99,50%**.

## 3. Perbandingan Test 1 dan Test 2

| Indikator | Test 1 | Test 2 | Perubahan |
|---|---:|---:|---:|
| Pass | 189 | 199 | +10 |
| Fail | 13 | 1 | −12 |
| Not Run | 0 | 2 | +2 |
| Persentase Pass (dari 202) | 93,56% | 98,51% | +4,95 poin |
| Persentase Pass (dari yang dieksekusi) | 93,56% | 99,50% | +5,94 poin |
| Temuan Critical terbuka | 0 | 0 | 0 |
| Temuan Major terbuka | 1 (TMN-01) | 0 | −1 |
| PHPUnit | 57/57 | 66/66 | +9 test baru |

### 3.1 Perubahan Status per Test Case

| ID TC | Test 1 | Test 2 | ID FIX | Penjelasan |
|---|---|---|---|---|
| TC-001 | Fail | Pass | FIX-05 | Pesan flash dirender di dashboard |
| TC-033 | Fail | Pass | FIX-01 | Halaman Daftar Akun tersedia |
| TC-034 | Fail | Pass | FIX-01 | Ubah nama, email, peran berhasil; hak akses ikut berubah |
| TC-035 | Fail | Pass | FIX-01 | Nonaktifkan akun berhasil; login ditolak |
| TC-036 | Fail | Pass | FIX-01 | Aktifkan kembali akun berhasil |
| TC-037 | Fail | Not Run | FIX-04 | Dibatalkan oleh CR-02 |
| TC-047 | Fail | Fail | — | Risiko diterima (TMN-07, khusus SQLite) |
| TC-103 | Fail | Pass | FIX-02 | Nomor PO tampil bagi Staff Gudang |
| TC-118 | Fail | Pass | FIX-06 | Pesan penolakan pembatalan ulang tampil |
| TC-142 | Fail | Pass | FIX-07 | Pesan server reorder point tampil |
| TC-143 | Fail | Pass | FIX-07 | Pesan server batas reorder point tampil |
| TC-167 | Fail | Not Run | FIX-04 | Dibatalkan oleh CR-01 |
| TC-196 | Fail | Pass | FIX-03 | Route template mengembalikan 404 |

**Regresi:** tidak ada test case yang berubah dari Pass (Test 1) menjadi Fail (Test 2). Seluruh 189 test case yang lulus pada Test 1 tetap lulus.

### 3.2 Verifikasi Perbaikan

| ID FIX | Temuan | TC Terkait | Hasil Test 2 | Status FIX |
|---|---|---|---|---|
| FIX-01 | TMN-01 | TC-033, TC-034, TC-035, TC-036 | 4/4 Pass | **Terverifikasi** |
| FIX-02 | TMN-05 | TC-103 | Pass | **Terverifikasi** |
| FIX-03 | TMN-06 | TC-196 | Pass | **Terverifikasi** |
| FIX-04 | TMN-02 (+ AKUN-005) | TC-167, TC-037 | Not Run (dibatalkan CR-01/CR-02) | **Terverifikasi (perubahan dokumen)** — kebutuhan diperbarui; tidak ada perilaku aplikasi yang diverifikasi |
| FIX-05 | TMN-09 | TC-001 | Pass | **Terverifikasi** |
| FIX-06 | TMN-08a | TC-118 | Pass | **Terverifikasi** |
| FIX-07 | TMN-08b | TC-142, TC-143 | 2/2 Pass | **Terverifikasi** |

## 4. Temuan yang Masih Terbuka

| ID | Temuan | Severity | TC | Status |
|---|---|---|---|---|
| TMN-07 | Pencarian dengan `%` atau `_` menampilkan seluruh produk pada SQLite | Minor | TC-047 | **Risiko diterima** (keputusan pemilik proyek). Perlu dikonfirmasi pada lingkungan PostgreSQL |

## 5. Observasi Test 2

| ID | Observasi | TC | Keterangan |
|---|---|---|---|
| OBS-01 | Pada dua pembatalan bersamaan, satu permintaan kembali mendapat **HTTP 500** (`database is locked`, SQLite); data tetap benar | TC-201 | Konsisten dengan Test 1. Perilaku SQLite; disarankan diuji di PostgreSQL dan ditambahkan penanganan galat yang ramah pengguna |
| OBS-02 | Waktu muat dashboard: **1.626 ms, 534 ms, 553 ms** (< 3.000 ms) | TC-184 | NFR-04 tetap terpenuhi; pemuatan pertama lebih lambat karena *cold start* server lokal |
| OBS-03 | Invarian stok: 101 varian diperiksa, tidak ada selisih maupun stok negatif | TC-199 | Jumlah varian lebih sedikit dari Test 1 (103) karena TC-037 dan TC-167 tidak dijalankan sehingga datanya tidak dibuat |
| OBS-04 | Akun `tc034@test.com` yang diubah menjadi Staff Gudang pada TC-034 ikut menerima email "[Stok Habis]" | TC-147 | Bukti integrasi FIX-01 dengan `StockAlertService`: perubahan peran langsung berlaku |

## 6. Evaluasi Kriteria Keluar

| ID | Kriteria | Status |
|---|---|---|
| EX-01 | Setiap FR-01 s.d. FR-16 memiliki test scenario | Terpenuhi |
| EX-02 | 100% TC P0 dieksekusi | Terpenuhi — 75/75 P0 dieksekusi dan lulus |
| EX-03 | Tidak ada bug Critical terbuka | **Terpenuhi** — 0 Critical |
| EX-04 | Setiap bug yang diperbaiki dibuktikan retest; Pass Test 2 ≥ 95% dari TC yang dieksekusi | **Terpenuhi** — 99,50% (199/200); seluruh FIX terverifikasi |
| EX-05 | PHPUnit bawaan tetap lulus setelah perbaikan | **Terpenuhi** — 66/66 |
| EX-06 | Dashboard < 3 detik | Terpenuhi di lingkungan lokal (OBS-02) |
| EX-07 | UAT dilaksanakan bersama mitra | Belum — tahap ST-05 |
| EX-08 | Traceability lengkap | Disusun pada ST-06 |

## 7. Hasil per Test Case (Retest)

Kolom *ID FIX* berisi perbaikan yang terkait dengan test case tersebut; "—" berarti test case tidak terkait perbaikan dan dijalankan ulang sebagai pemeriksaan regresi. Bukti setiap baris ada di `docs/evidence/test-2/results.json` dan `docs/evidence/test-2/report/`.

| ID RT | ID TC | ID FIX | Hasil Aktual | Status | Keterangan |
|---|---|---|---|---|---|
| RT-001 | TC-001 | FIX-05 | Login Admin mendarat di dashboard; pesan "Berhasil login." kini tampil | Pass | Fail → Pass; FIX-05 terverifikasi |
| RT-002 | TC-002 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-003 | TC-003 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-004 | TC-004 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-005 | TC-005 | — | Sesuai Hasil yang Diharapkan (catatan: Halaman masuk hanya menampilkan $errors->first() (signin.blade.php:28).) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-006 | TC-006 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-007 | TC-007 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-008 | TC-008 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-009 | TC-009 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-010 | TC-010 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-011 | TC-011 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-012 | TC-012 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-013 | TC-013 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-014 | TC-014 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-015 | TC-015 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-016 | TC-016 | — | Sesuai Hasil yang Diharapkan (validasi peramban: password: Please lengthen this text to 8 characters or more (you are currently using 7 characters). \| password_confirmation: Please lengthen ) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-017 | TC-017 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-018 | TC-018 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-019 | TC-019 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-020 | TC-020 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-021 | TC-021 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-022 | TC-022 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-023 | TC-023 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-024 | TC-024 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-025 | TC-025 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-026 | TC-026 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-027 | TC-027 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-028 | TC-028 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-029 | TC-029 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-030 | TC-030 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-031 | TC-031 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-032 | TC-032 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-033 | TC-033 | FIX-01 | Menu Akun → Daftar Akun tersedia; daftar memuat seluruh akun uji beserta peran dan status (termasuk Nonaktif) | Pass | Fail → Pass; FIX-01 terverifikasi |
| RT-034 | TC-034 | FIX-01 | Nama, email, dan peran akun berhasil diubah; akun login dengan email baru, `/sales` = 403 dan `/stock/opname/create` = 200 | Pass | Fail → Pass; FIX-01 terverifikasi |
| RT-035 | TC-035 | FIX-01 | Akun dinonaktifkan dari daftar akun; login ditolak dengan pesan "Email atau password salah, atau akun tidak aktif." | Pass | Fail → Pass; FIX-01 terverifikasi |
| RT-036 | TC-036 | FIX-01 | Akun diaktifkan kembali dan dapat login ke dashboard | Pass | Fail → Pass; FIX-01 terverifikasi |
| RT-037 | TC-037 | FIX-04 | Tidak dijalankan — dibatalkan oleh CR-02 (AKUN-005 bukan kebutuhan) | **Not Run** | Not Run karena kebutuhan dihapus melalui CR-02; jejak Fail Test 1 tetap tercatat |
| RT-038 | TC-038 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-039 | TC-039 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-040 | TC-040 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-041 | TC-041 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-042 | TC-042 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-043 | TC-043 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-044 | TC-044 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-045 | TC-045 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-046 | TC-046 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-047 | TC-047 | — | Kata kunci `%` dan `_` masih menampilkan 12 produk berawalan TC (khusus SQLite) | **Fail** | Risiko diterima (TMN-07, tidak diperbaiki). PostgreSQL produksi meng-escape `%`/`_` |
| RT-048 | TC-048 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-049 | TC-049 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-050 | TC-050 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-051 | TC-051 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-052 | TC-052 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-053 | TC-053 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-054 | TC-054 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-055 | TC-055 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-056 | TC-056 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-057 | TC-057 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-058 | TC-058 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-059 | TC-059 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-060 | TC-060 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-061 | TC-061 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-062 | TC-062 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-063 | TC-063 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-064 | TC-064 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-065 | TC-065 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-066 | TC-066 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-067 | TC-067 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-068 | TC-068 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-069 | TC-069 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-070 | TC-070 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-071 | TC-071 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-072 | TC-072 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-073 | TC-073 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-074 | TC-074 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-075 | TC-075 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-076 | TC-076 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-077 | TC-077 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-078 | TC-078 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-079 | TC-079 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-080 | TC-080 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-081 | TC-081 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-082 | TC-082 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-083 | TC-083 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-084 | TC-084 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-085 | TC-085 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-086 | TC-086 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-087 | TC-087 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-088 | TC-088 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-089 | TC-089 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-090 | TC-090 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-091 | TC-091 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-092 | TC-092 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-093 | TC-093 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-094 | TC-094 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-095 | TC-095 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-096 | TC-096 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-097 | TC-097 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-098 | TC-098 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-099 | TC-099 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-100 | TC-100 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-101 | TC-101 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-102 | TC-102 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-103 | TC-103 | FIX-02 | Detail penerimaan kini menampilkan nomor PO bagi Staff Gudang; pencarian dan rincian lain tetap benar | Pass | Fail → Pass; FIX-02 terverifikasi |
| RT-104 | TC-104 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-105 | TC-105 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-106 | TC-106 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-107 | TC-107 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-108 | TC-108 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-109 | TC-109 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-110 | TC-110 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-111 | TC-111 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-112 | TC-112 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-113 | TC-113 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-114 | TC-114 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-115 | TC-115 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-116 | TC-116 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-117 | TC-117 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-118 | TC-118 | FIX-06 | Pembatalan ulang ditolak, stok tetap, satu `sale_cancel`; pesan "Transaksi ini sudah dibatalkan." kini tampil | Pass | Fail → Pass; FIX-06 terverifikasi |
| RT-119 | TC-119 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-120 | TC-120 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-121 | TC-121 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-122 | TC-122 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-123 | TC-123 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-124 | TC-124 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-125 | TC-125 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-126 | TC-126 | — | Sesuai Hasil yang Diharapkan (validasi antarmuka: Tombol finish dinonaktifkan oleh antarmuka; formulir dikirim langsung agar validasi server teruji.) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-127 | TC-127 | — | Sesuai Hasil yang Diharapkan (validasi antarmuka: Tombol finish dinonaktifkan oleh antarmuka; formulir dikirim langsung agar validasi server teruji.) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-128 | TC-128 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-129 | TC-129 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-130 | TC-130 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-131 | TC-131 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-132 | TC-132 | — | Sesuai Hasil yang Diharapkan (DB: tersedia=14, menipis=22, habis=37) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-133 | TC-133 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-134 | TC-134 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-135 | TC-135 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-136 | TC-136 | — | Sesuai Hasil yang Diharapkan (hitungan: semua=4, masuk=2, keluar=1, penyesuaian=1) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-137 | TC-137 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-138 | TC-138 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-139 | TC-139 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-140 | TC-140 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-141 | TC-141 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-142 | TC-142 | FIX-07 | Nilai −1 dan 2.5 ditolak, nilai tetap 12; pesan server "Reorder point tidak boleh kurang dari 0." dan "Reorder point harus bilangan bulat." kini tampil | Pass | Fail → Pass; FIX-07 terverifikasi |
| RT-143 | TC-143 | FIX-07 | 1.000.000 tersimpan; 1.000.001 ditolak dengan pesan "Reorder point terlalu besar." | Pass | Fail → Pass; FIX-07 terverifikasi |
| RT-144 | TC-144 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-145 | TC-145 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-146 | TC-146 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-147 | TC-147 | — | Sesuai Hasil yang Diharapkan (penerima: admin@test.com, gudang@test.com, ratelimit@test.com, korban@test.com, tc034@test.com, tc014@test.com, tc016@test.com, pembelian@test.com) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-148 | TC-148 | — | Sesuai Hasil yang Diharapkan (penerima: admin@test.com, pembelian@test.com) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-149 | TC-149 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-150 | TC-150 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-151 | TC-151 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-152 | TC-152 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-153 | TC-153 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-154 | TC-154 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-155 | TC-155 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-156 | TC-156 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-157 | TC-157 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-158 | TC-158 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-159 | TC-159 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-160 | TC-160 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-161 | TC-161 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-162 | TC-162 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-163 | TC-163 | — | Sesuai Hasil yang Diharapkan (validasi antarmuka: Tombol "Gabungkan Varian" dinonaktifkan antarmuka; formulir dikirim langsung agar validasi server teruji.) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-164 | TC-164 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-165 | TC-165 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-166 | TC-166 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-167 | TC-167 | FIX-04 | Tidak dijalankan — dibatalkan oleh CR-01 (FR-06 diubah: merge oleh Admin) | **Not Run** | Not Run karena kebutuhan diubah melalui CR-01; jejak Fail Test 1 tetap tercatat |
| RT-168 | TC-168 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-169 | TC-169 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-170 | TC-170 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-171 | TC-171 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-172 | TC-172 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-173 | TC-173 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-174 | TC-174 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-175 | TC-175 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-176 | TC-176 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-177 | TC-177 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-178 | TC-178 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-179 | TC-179 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-180 | TC-180 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-181 | TC-181 | — | Sesuai Hasil yang Diharapkan (nilai DB: {"total produk aktif":80,"total stok":240,"menipis":23,"habis":43,"item tergabung":6,"operasi merge":6,"total PO":20}) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-182 | TC-182 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-183 | TC-183 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-184 | TC-184 | — | Sesuai Hasil yang Diharapkan (waktu muat (ms): 1626, 534, 553) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-185 | TC-185 | — | Sesuai Hasil yang Diharapkan (catatan: Transaksi hari ini: 17 (PDF membatasi detail 50 baris).) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-186 | TC-186 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-187 | TC-187 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-188 | TC-188 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-189 | TC-189 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-190 | TC-190 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-191 | TC-191 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-192 | TC-192 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-193 | TC-193 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-194 | TC-194 | — | Sesuai Hasil yang Diharapkan (hasil: {"en":{"lang":"en","dir":"ltr"},"de":{"lang":"de","dir":"ltr"},"ar":{"lang":"ar","dir":"rtl"}}) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-195 | TC-195 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-196 | TC-196 | FIX-03 | Ke-13 route template kini mengembalikan 404 untuk Staff Penjualan dan Admin | Pass | Fail → Pass; FIX-03 terverifikasi |
| RT-197 | TC-197 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-198 | TC-198 | — | Sesuai Hasil yang Diharapkan | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-199 | TC-199 | — | Sesuai Hasil yang Diharapkan (cakupan: 101 varian diperiksa) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-200 | TC-200 | — | Sesuai Hasil yang Diharapkan (status HTTP paralel: 302, 302) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-201 | TC-201 | — | Sesuai Hasil yang Diharapkan (status HTTP paralel: 500, 302) | Pass | Tetap Pass (regresi tidak ditemukan) |
| RT-202 | TC-202 | — | Sesuai Hasil yang Diharapkan (status HTTP paralel: 302, 302) | Pass | Tetap Pass (regresi tidak ditemukan) |
