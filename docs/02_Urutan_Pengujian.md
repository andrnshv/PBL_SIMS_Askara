# 02 — Urutan Pengujian

**LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA**

| Atribut | Keterangan |
|---|---|
| ID Dokumen | PRJ-01 / Dokumen 02 |
| Versi | 1.0 (draf, menunggu persetujuan) |
| Tanggal | 6 Desember 2026 |
| Acuan | `01_Proposal_Project_Charter.md` v1.1; kriteria dosen `Peta Langkah Scenario EMPEROR.pdf` (bagian Tahapan Pengujian) |

> Dokumen ini berisi **rencana urutan** pengujian. Status tiap tahap (selesai/belum) dicatat pada laporan masing-masing tahap, bukan di sini.

---

## 1. Tabel Tahapan Pengujian

| ID | Tahapan | Aktivitas | Output | Kriteria Selesai |
|---|---|---|---|---|
| ST-01 | Perencanaan | Menganalisis dokumen proyek dan kode; menyusun proposal, scope, test scenario, dan test case; menyiapkan lingkungan uji, akun, data dummy, dan Playwright | Dokumen 01–05; `E2eSeeder`; `playwright.config.js`; script `tests/e2e/*.spec.js` | Dokumen 01–05 disetujui; seluruh kriteria masuk EN-01 s.d. EN-05 (Dokumen 01 §10.1) terpenuhi |
| ST-02 | Test 1 | Menjalankan **seluruh** test case pada `main@fce5a1d` tanpa perubahan kode; mencatat hasil aktual, severity, dan jenis temuan (Defect/Gap kebutuhan); menyimpan bukti | `06_Laporan_Test_1.md`; `docs/evidence/test-1/` (screenshot, trace, laporan HTML/JSON, log) | Setiap test case berstatus Pass, Fail, atau Not Run beserta alasan; 100% test case P0 dieksekusi; setiap Fail punya bukti |
| ST-03 | Perbaikan | Menyusun daftar bug dari Test 1 dan urutan perbaikan; memperbaiki kode atau memperbarui dokumen kebutuhan (untuk gap yang disengaja); menjalankan PHPUnit setelah tiap perbaikan | `07_Tahapan_Perbaikan.md`; commit perbaikan di branch `qa/e2e-testing` (satu FIX = satu commit yang dapat ditelusuri) | Setiap temuan yang disepakati punya ID FIX, file yang diubah tercatat, PHPUnit bawaan tetap lulus; status FIX = "Siap retest" (belum "Terverifikasi") |
| ST-04 | Test 2 | Menjalankan ulang **seluruh** test case Test 1 (bukan hanya yang gagal) pada kode hasil perbaikan; membandingkan hasil Test 1 dan Test 2 | `08_Laporan_Test_2.md`; `docs/evidence/test-2/` | Seluruh test case dieksekusi ulang; status FIX menjadi "Terverifikasi" hanya jika test case terkait Pass; tidak ada bug Critical terbuka (EX-03) |
| ST-05 | UAT | Menjelaskan tujuan pengujian kepada perwakilan pengguna mitra; mendampingi pengguna menjalankan skenario UAT tanpa mengambil alih; mencatat kendala dan masukan; pengguna mengisi kuesioner Likert 1–5; merekap hasil | `09_UAT.md` (skenario, catatan pengamatan, kuesioner, rekap); lembar persetujuan mitra | Hasil direkap dari jawaban nyata responden; ditandatangani mitra. Jika belum terlaksana, ditandai **belum dilakukan** |
| ST-06 | Laporan Akhir | Menyusun traceability matrix; mengevaluasi 4 karakteristik mutu; menyusun kesimpulan, rekomendasi, dan lampiran bukti; menyusun PDF laporan akhir | `10_Traceability_Matrix.md`; `Laporan_Testing_Final.pdf` | Seluruh ID TS → TC → Test 1 → FIX → RT terhubung (EX-08); laporan disetujui PM dan diserahkan ke dosen |

## 2. Pemetaan ke Tahapan Kriteria Dosen

Kriteria dosen menetapkan empat tahap. Keenam tahap di atas memenuhinya sebagai berikut:

| Tahap Kriteria Dosen | Tahap SIMS Askara | Bukti Pemenuhan |
|---|---|---|
| 1. Review baseline, SRS, and test documents | ST-01 | Analisis Project Charter, Scope Statement, Use Case (FR-01 s.d. FR-16), Laporan Kemajuan M1, dan kode; daftar FR/NFR acuan (Dokumen 01 Lampiran A) |
| 2. Verify environment, test data, and traceability | ST-01 | Lingkungan terisolasi (Dokumen 01 §7), akun dan data dummy, traceability ke dalam (fitur → scenario → test case) dan ke luar (scenario → FR/NFR) |
| 3. Execute independent software quality testing | ST-02, ST-04 | Eksekusi Playwright Test 1 dan Test 2 dengan bukti |
| 4. Evaluate quality characteristics | ST-06 (dengan masukan ST-05) | Evaluasi Functional Suitability, Security, Reliability, Performance Efficiency |

Tahap ST-03 (Perbaikan) dan ST-05 (UAT) merupakan tambahan dari prompt kerja dan kriteria sukses Project Charter; keduanya tidak bertentangan dengan kriteria dosen.

## 3. Rincian Aktivitas per Tahap

### ST-01 — Perencanaan

| ID | Aktivitas | Output | Status Saat Dokumen Ini Disusun |
|---|---|---|---|
| ST-01.1 | Analisis dokumen proyek dan kriteria dosen | Hasil Tahap 1 | Selesai |
| ST-01.2 | Penetapan versi kode dan lingkungan terisolasi | Worktree `qa/e2e-testing`, `.env.e2e`, SQLite | Selesai |
| ST-01.3 | Penyiapan akun uji lima kondisi | `database/seeders/E2eSeeder.php` | Selesai, login terverifikasi |
| ST-01.4 | Proposal dan Project Charter pengujian | `01_Proposal_Project_Charter.md` | Draf v1.1 |
| ST-01.5 | Urutan pengujian | `02_Urutan_Pengujian.md` (dokumen ini) | Draf |
| ST-01.6 | Scope pengujian beserta prioritas dan urutan modul | `03_Scope_Pengujian.md` | Belum |
| ST-01.7 | Inventaris calon scenario dan test scenario | `04_Test_Scenario.md` | Belum |
| ST-01.8 | Test case (Peta Langkah) | `05_Test_Case.md` | Belum |
| ST-01.9 | Data dummy produk, varian, supplier, stok awal, fixture CSV Accurate | Perluasan `E2eSeeder` / fixture Playwright | Belum |
| ST-01.10 | Instalasi Playwright, konfigurasi, dan smoke test | `playwright.config.js`, `tests/e2e/` | Belum |

### ST-02 — Test 1

| ID | Aktivitas |
|---|---|
| ST-02.1 | Reset basis data uji: `migrate:fresh` + `E2eSeeder` (hanya `--env=e2e`) |
| ST-02.2 | Jalankan PHPUnit bawaan sebagai baseline dan catat hasilnya |
| ST-02.3 | Jalankan suite Playwright sesuai urutan modul pada `03_Scope_Pengujian.md` (P0 lebih dahulu, kemudian P1 dan P2) |
| ST-02.4 | Arsipkan laporan HTML/JSON, screenshot, trace, dan potongan `laravel.log` ke `docs/evidence/test-1/` |
| ST-02.5 | Tinjau setiap Fail: pastikan penyebabnya ada di aplikasi, bukan di script atau data uji. Kesalahan script diperbaiki lalu test case dijalankan ulang; kegagalan aplikasi dicatat apa adanya |
| ST-02.6 | Klasifikasi temuan: jenis (Defect/Gap kebutuhan), severity, prioritas perbaikan |
| ST-02.7 | Susun `06_Laporan_Test_1.md` beserta rekap Pass/Fail/Not Run |

### ST-03 — Perbaikan

| ID | Aktivitas |
|---|---|
| ST-03.1 | Susun daftar perbaikan dan urutannya (Critical prioritas tinggi → Major prioritas tinggi → Critical berikutnya → Major berikutnya → Minor → Trivial); minta persetujuan |
| ST-03.2 | Putuskan penyelesaian gap kebutuhan (GAP-02, GAP-03): ubah kode atau perbarui dokumen kebutuhan |
| ST-03.3 | Pasang Laravel Boost sesuai `CLAUDE.md` sebelum perubahan kode pertama |
| ST-03.4 | Kerjakan perbaikan satu per satu; satu FIX satu commit; jalankan PHPUnit setelah tiap perbaikan |
| ST-03.5 | Perbaikan yang memerlukan perubahan skema basis data dijelaskan dampaknya dan dimintakan persetujuan sebelum dikerjakan |
| ST-03.6 | Jalankan `npm run build` bila ada perubahan Blade/CSS/JS |

### ST-04 — Test 2

| ID | Aktivitas |
|---|---|
| ST-04.1 | Reset basis data uji dengan prosedur yang sama dengan ST-02.1 |
| ST-04.2 | Jalankan PHPUnit bawaan (pemeriksaan regresi) |
| ST-04.3 | Jalankan **seluruh** suite Playwright tanpa mengubah langkah atau Expected test case |
| ST-04.4 | Isi tabel RT (ID RT, ID TC, ID FIX, hasil aktual, status) dan tabel perbandingan Test 1 vs Test 2 |
| ST-04.5 | Temuan baru pada Test 2 (regresi) dicatat sebagai temuan baru dengan ID FIX baru, bukan menimpa hasil Test 1 |

### ST-05 — UAT

| ID | Aktivitas |
|---|---|
| ST-05.1 | Konfirmasi jadwal dan peserta UAT dengan mitra melalui PM |
| ST-05.2 | Siapkan skenario UAT per peran (Staff Gudang, Penjualan, Pembelian; Admin bila tersedia) dan kuesioner Likert 1–5 |
| ST-05.3 | Penguji menjelaskan tujuan pengujian |
| ST-05.4 | Pengguna menjalankan skenario dengan didampingi; penguji mengamati tanpa mengambil alih |
| ST-05.5 | Penguji mencatat kendala dan masukan |
| ST-05.6 | Pengguna mengisi kuesioner setelah seluruh skenario selesai |
| ST-05.7 | Rekap dan analisis skor dari jawaban nyata |

### ST-06 — Laporan Akhir

| ID | Aktivitas |
|---|---|
| ST-06.1 | Susun traceability matrix TS → TC → Test 1 → FIX → RT → status akhir |
| ST-06.2 | Evaluasi 4 karakteristik mutu berdasarkan hasil Test 2 dan UAT |
| ST-06.3 | Susun kesimpulan, rekomendasi, dan lampiran bukti |
| ST-06.4 | Susun `Laporan_Testing_Final.pdf` mengikuti gaya visual laporan audit acuan |

## 4. Ketergantungan dan Gerbang Persetujuan

```text
ST-01 Perencanaan ──[setuju dok. 01–05]──► ST-02 Test 1 ──[setuju daftar & urutan FIX]──► ST-03 Perbaikan
                                                                                              │
ST-06 Laporan Akhir ◄──[hasil UAT / status "belum dilakukan"]── ST-05 UAT ◄──[EX-03 terpenuhi]── ST-04 Test 2
```

| Gerbang | Syarat untuk lanjut | Diputuskan oleh |
|---|---|---|
| G-01 | Dokumen 01–05 disetujui; kriteria masuk EN-01 s.d. EN-05 terpenuhi | Pemilik proyek / PM |
| G-02 | Laporan Test 1 disetujui; daftar dan urutan FIX disetujui | Pemilik proyek / PM |
| G-03 | Seluruh FIX yang disepakati selesai dan PHPUnit lulus | Tim pengembang |
| G-04 | Test 2 selesai; tidak ada bug Critical terbuka | Pemilik proyek / PM |
| G-05 | UAT selesai atau dinyatakan belum dilakukan beserta alasannya | PM bersama mitra |

## 5. Prinsip yang Berlaku di Semua Tahap

| ID | Prinsip |
|---|---|
| PR-01 | Seluruh eksekusi hanya pada `APP_ENV=e2e` dengan SQLite lokal; `.env` proyek utama dan koneksi Supabase tidak disentuh |
| PR-02 | Basis kode dibekukan di `main@fce5a1d`; perubahan hanya berasal dari FIX yang tercatat |
| PR-03 | Langkah dan Expected test case tidak diubah antara Test 1 dan Test 2, agar kedua hasil sebanding |
| PR-04 | Tidak ada hasil, bukti, persentase, atau responden yang dikarang; yang tidak dijalankan berstatus Not Run beserta alasan |
| PR-05 | Temuan audit kode lama tidak disalin; temuan hanya dilaporkan bila terbukti dari eksekusi |
| PR-06 | Sebuah fitur tidak dinyatakan lulus hanya karena halamannya terbuka; Expected harus memeriksa efek (stok, log, status, penolakan server) |
