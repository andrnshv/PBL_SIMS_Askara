# 01 — Proposal dan Project Charter Pengujian

**LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA**

| Atribut | Keterangan |
|---|---|
| ID Dokumen | PRJ-01 |
| Versi | 1.2 — lihat Riwayat Perubahan di akhir dokumen |
| Tanggal | 6 Desember 2026 |
| Sistem yang diuji | SIMS Askara — Sistem Informasi Manajemen Stok dan Penjualan PT Askara Mulia Sejahtera |
| Versi kode yang diuji | Branch `main`, commit `fce5a1d` (Merge PR #61, 5 Desember 2026), diuji pada branch kerja `qa/e2e-testing` |
| Penyusun | Kelompok 5 SIB-3G, Politeknik Negeri Malang |
| Acuan kriteria | `Peta Langkah Scenario EMPEROR.pdf` (kriteria dosen) |

> **Catatan sifat dokumen.** Sesuai kriteria dosen, dokumen ini dan dokumen 02–05 hanya berisi **rancangan** pengujian. Status lulus/gagal **tidak** dicantumkan di sini; hasil eksekusi dilaporkan terpisah pada dokumen 06 (Test 1) dan 08 (Test 2). Pemisahan ini disengaja: rancangan dibaca untuk menilai apakah yang diuji sudah benar, sedangkan hasil run dibaca untuk menilai produknya.

---

## 1. Identitas Proyek

| ID | Atribut | Keterangan | Sumber |
|---|---|---|---|
| PRJ-01.1 | Nama proyek | Pengembangan Sistem Informasi Manajemen Stok dan Penjualan untuk Meningkatkan Akurasi dan Konsistensi Data Produk pada PT Askara Mulia Sejahtera | Project Charter §1 |
| PRJ-01.2 | Sponsor | PT Askara Mulia Sejahtera | Project Charter §1 |
| PRJ-01.3 | Manajer Proyek | Anindya Naura Putri Azzahra | Project Charter §1 |
| PRJ-01.4 | Mata kuliah terkait | Manajemen Proyek SI; Pemrograman Web Lanjut; Penjaminan Mutu Perangkat Lunak | Laporan Kemajuan M1 §1.2 |
| PRJ-01.5 | Teknologi | Laravel 13.36.0, PHP 8.3.30, Blade + Alpine.js + Tailwind CSS 4, Vite 7, DomPDF | `composer.json`, `package.json`, `php artisan --version` |
| PRJ-01.6 | Database produksi | PostgreSQL (Supabase) — **tidak disentuh dalam pengujian** | `.env` proyek utama |
| PRJ-01.7 | Database pengujian | SQLite lokal terisolasi (`database/e2e.sqlite`, `APP_ENV=e2e`) | `.env.e2e` |

## 2. Latar Belakang Pengujian

PT Askara Mulia Sejahtera sebelumnya mencatat stok dan penjualan di Accurate, yang tidak mendukung struktur produk induk-varian dan tidak mengizinkan koreksi nama item yang sudah dipakai dalam transaksi. Akibatnya sekitar 100 jenis barang riil tercatat sebagai kurang lebih 200 entri item. SIMS Askara dibangun untuk menyelesaikan masalah tersebut melalui struktur produk induk-varian, koreksi nama dan penggabungan item duplikat dengan audit trail, serta pengelolaan stok, penjualan, reorder point, dan pembelian.

Pengujian diperlukan karena:

1. **Integritas data adalah inti nilai sistem.** Kesalahan pada stok, harga pokok (WAC), atau histori transaksi setelah rename/merge langsung menggagalkan tujuan proyek (Scope Statement, NFR-02).
2. **Banyak modul saling memengaruhi.** Penjualan, stok masuk, opname, void penerimaan, dan merge varian sama-sama mengubah `current_stock`; satu kesalahan merambat ke reorder point, notifikasi, dashboard, dan laporan PDF.
3. **Empat peran dengan hak akses berbeda.** Akses di luar hak harus ditolak oleh server, bukan hanya disembunyikan di menu (Scope Statement, kriteria Autentikasi & Hak Akses).
4. **Kriteria penerimaan deliverable "Laporan Pengujian"** mensyaratkan semua FR diuji dengan skenario tertulis, tidak ada bug kritis yang belum diperbaiki, dan UAT dilakukan bersama perwakilan mitra (Scope Statement hlm. 4).
5. Versi `main` terbaru (5 Desember 2026) memuat 64 commit baru sejak audit kode sebelumnya, termasuk fitur pembatalan penjualan, void penerimaan, rename, penutupan PO, dan ekspor PDF yang belum pernah diuji secara end-to-end.

## 3. Tujuan Pengujian

| ID | Tujuan | Ukuran Keberhasilan |
|---|---|---|
| PRJ-01.T1 | Memverifikasi seluruh kebutuhan fungsional FR-01 s.d. FR-16 berjalan sesuai Use Case dan kriteria penerimaan Scope Statement | Setiap FR terhubung ke minimal satu test scenario dan hasil eksekusinya tercatat |
| PRJ-01.T2 | Memastikan hak akses berbasis peran ditegakkan di server dan konsisten dengan menu/tombol di antarmuka | Matriks route × peran teruji untuk tamu, akun nonaktif, dan 4 peran |
| PRJ-01.T3 | Memastikan integritas data stok, harga pokok, dan histori transaksi terjaga pada alur lintas modul (NFR-02) | Skenario integrasi antar modul tereksekusi dengan pemeriksaan nilai akhir di basis data/antarmuka |
| PRJ-01.T4 | Menemukan, mengklasifikasikan, memperbaiki, dan memverifikasi ulang bug | Setiap bug memiliki ID FIX dan dibuktikan oleh retest (Test 2) |
| PRJ-01.T5 | Menilai kesiapan sistem dari sisi pengguna melalui UAT | UAT dilaksanakan dengan pengguna nyata dan hasil kuesioner direkap apa adanya |
| PRJ-01.T6 | Menghasilkan dokumentasi dan script otomatis yang dapat dijalankan ulang | Script Playwright di `tests/e2e/` dapat dijalankan dengan satu perintah dan menghasilkan bukti |

## 4. Ruang Lingkup (Tingkat Tinggi)

Rincian lengkap beserta prioritas disusun pada dokumen **03_Scope_Pengujian.md**. Ringkasannya:

### 4.1 Termasuk (In Scope)

| ID | Fitur | Kebutuhan | Route |
|---|---|---|---|
| F-01 | Autentikasi (login, logout, rate limit, akun nonaktif, tambah akun, ganti bahasa) | FR-01, FR-02 | 7 |
| F-02 | Hak akses berbasis peran (server dan menu) | FR-01 | seluruh route |
| F-03 | Dashboard konsolidasi | FR-15, NFR-04 | 1 |
| F-04 | Profil pengguna | — | 2 |
| F-05 | Master produk induk | FR-03, FR-13 | 7 |
| F-06 | Varian produk (tanpa unggah gambar, lihat §11) | FR-03 | 5 |
| F-07 | Koreksi nama produk/varian + `product_rename_logs` | FR-04, FR-05, NFR-02 | 2 |
| F-08 | Penggabungan (merge) varian + `product_merge_logs` | FR-06, NFR-02 | 2 |
| F-09 | Migrasi dan pemetaan data Accurate | Deliverable migrasi | 11 |
| F-10 | Penjualan POS, riwayat, detail, pembatalan, PDF | FR-12, FR-13, FR-16 | 6 |
| F-11 | Daftar stok, riwayat pergerakan stok, PDF | FR-11, FR-13 | 3 |
| F-12 | Stok masuk, penerimaan barang, void, PDF, harga pokok (WAC) | FR-08, FR-14 | 6 |
| F-13 | Stock opname, PDF | FR-09 | 8 |
| F-14 | Reorder point | FR-07, FR-10 | 2 |
| F-15 | Purchase Order (draft, kirim, tutup, batal, PDF) | FR-14 | 10 |
| F-16 | Supplier | FR-14 | 7 |
| F-17 | Notifikasi stok menipis (email, diverifikasi via log) | FR-10 | — |
| F-18 | Route template bawaan (hanya pemeriksaan akses/keamanan) | — | 13 |
| F-19 | Manajemen akun: ubah dan nonaktifkan akun pengguna | FR-02 | 0 (belum ada di kode — **gap kebutuhan**, lihat Lampiran A) |

> **Kebutuhan yang belum diimplementasikan tetap masuk cakupan.** Kebutuhan yang tertulis di dokumen proyek tetapi belum ada di kode (gap kebutuhan) tetap dirancang test case-nya sejak awal. Pada Test 1 test case tersebut berstatus **Fail** dengan hasil aktual "fitur tidak tersedia", lalu diperbaiki pada tahap perbaikan (ST-03), dan **test case yang sama** dijalankan ulang pada Test 2. Dengan demikian jejak TC → Test 1 → FIX → Test 2 tidak terputus.

### 4.2 Tidak Termasuk (Out of Scope)

| ID | Item | Alasan |
|---|---|---|
| OS-01 | Unggah dan hapus gambar varian | `ProductVariantController.php:292` selalu mengirim berkas ke Supabase Storage; pengujian dilarang menyentuh layanan Supabase |
| OS-02 | Perilaku khusus PostgreSQL (`ilike`, sensitivitas huruf, tipe data) | Pengujian memakai SQLite terisolasi; dicatat sebagai batasan |
| OS-03 | Pengiriman email melalui SMTP nyata | `MAIL_MAILER=log`; yang diuji adalah isi dan penerima email di log |
| OS-04 | Uji beban (load/stress test) dan pengukuran di server produksi | Belum ada ambang beban yang disepakati; Performance Efficiency hanya diukur untuk NFR-04 di lingkungan lokal |
| OS-05 | Deployment, hosting, dan konfigurasi produksi | Di luar wewenang pengujian; konfigurasi produksi tidak boleh diubah |
| OS-06 | Payment gateway, akuntansi/pajak penuh, aplikasi mobile native, kanal e-commerce | Exclusions pada Scope Statement |

## 5. Stakeholder dan Tanggung Jawab

Nama dan peran diambil dari Project Charter dan Laporan Kemajuan M1. Pembagian tanggung jawab pengujian di bawah adalah **usulan** dan perlu dikonfirmasi tim.

| ID | Stakeholder | Peran Proyek | Tanggung Jawab dalam Pengujian |
|---|---|---|---|
| SH-01 | PT Askara Mulia Sejahtera | Sponsor dan mitra | Menyediakan perwakilan pengguna untuk UAT; menandatangani hasil UAT |
| SH-02 | Perwakilan Staff Gudang, Penjualan, Pembelian (mitra) | Pengguna akhir | Menjalankan skenario UAT dan mengisi kuesioner |
| SH-03 | Pramana Yoga Saputra, S.Kom., M.MT. | Dosen MPSI | Menyetujui perubahan ruang lingkup/jadwal yang signifikan |
| SH-04 | Dr. Rakhmat Arianto, S.ST., M.Kom. | Dosen PMPL | Pemberi kriteria pengujian; menilai laporan pengujian |
| SH-05 | Ade Ismail, S.Kom., M.Ti. | Dosen PWL | Penilai kualitas implementasi web |
| SH-06 | Anindya Naura Putri Azzahra | Project Manager, Frontend & UI/UX | Menyetujui dokumen tiap tahap; koordinasi jadwal UAT dengan mitra |
| SH-07 | Narendra Daniswara Alamsyah | Frontend Developer & QA Tester | Penanggung jawab utama perancangan dan eksekusi pengujian; pendamping UAT |
| SH-08 | Andrian Sheva Azhar Faizal | Backend Developer | Memperbaiki bug backend; meninjau hasil retest |
| SH-09 | Muchammad Nabil Haykal Widarto | Backend Developer & Database Designer | Memperbaiki bug backend/basis data; menyiapkan lingkungan dan data uji |
| SH-10 | Nafilah Firyal Hana | Frontend Developer & UI/UX | Memperbaiki bug antarmuka; pendamping UAT |

> **Deklarasi penggunaan AI.** Penyusunan script Playwright, draf dokumen, dan analisis kode dibantu asisten AI (Claude Code). Seluruh hasil eksekusi berasal dari run nyata dan ditinjau tim; tidak ada hasil, bukti, atau responden yang dikarang.

## 6. Metodologi Pengujian

### 6.1 Pendekatan

Pengujian bersifat **black-box end-to-end** terhadap aplikasi yang berjalan, dilengkapi pemeriksaan kondisi basis data uji untuk memverifikasi efek samping (stok, log, status). Mengikuti kriteria dosen, setiap scenario diuji pada **dua lapis**:

| Lapis | Keterangan |
|---|---|
| E2E (UI) | Playwright mengendalikan peramban Chromium seperti pengguna: membuka menu, mengisi form, menekan tombol, membaca tampilan |
| API (HTTP) | Playwright `request` mengirim permintaan langsung ke endpoint (mis. `PUT`, `PATCH`, `DELETE`) untuk menguji penegakan aturan di server yang tidak terlihat dari antarmuka |

### 6.2 Alur Perancangan (mengikuti kriteria dosen)

```text
Inventaris fitur (F-01..F-18)
  → Calon scenario  (ID per fitur, kategori, risk, prioritas P0/P1/P2, keputusan)
    → Test scenario  (TS-xx, kode fitur, sumber file:baris)
      → Test case / Peta Langkah (TC-xx: Langkah · Endpoint · UI · Expected)
        → Integrasi antar modul + Traceability ke FR/NFR
```

### 6.3 Teknik Perancangan Test Case

| Kategori (kriteria dosen) | Teknik | Contoh di SIMS Askara |
|---|---|---|
| happy | Alur normal | Checkout penjualan mengurangi stok varian |
| negatif | Equivalence partitioning (kelas tidak valid) | Login dengan password salah; penjualan melebihi stok |
| boundary | Boundary value analysis | Jumlah 0, 1, dan stok maksimum; panjang teks 255/256 |
| security | Matriks hak akses, uji langsung endpoint | Staff Penjualan mengirim `POST /purchase-orders` → 403 |
| state transition | Diagram status | PO `draft → ordered → partial → closed_partial`; penjualan `completed → cancelled` |
| concurrency | Dua permintaan paralel | Dua checkout bersamaan atas stok terakhir (NFR-03) |
| destruktif | Hapus/void dengan data uji sekali pakai | Void penerimaan, hapus draft PO |

### 6.4 Karakteristik Mutu yang Dievaluasi (ISO/IEC 25010, sesuai kriteria dosen)

| ID | Karakteristik | Pertanyaan | Cakupan pada SIMS Askara |
|---|---|---|---|
| QC-01 | Functional Suitability | Apakah fungsinya ada, benar, dan sesuai kebutuhan? | FR-01 s.d. FR-16, kriteria penerimaan Scope Statement |
| QC-02 | Security | Apakah data dan wewenang terjaga? | Autentikasi, rate limit, akun nonaktif, 403 per peran, mass assignment, CSRF |
| QC-03 | Reliability | Apakah tetap benar saat dipakai bersamaan atau saat terjadi gangguan? | NFR-02 (histori tidak hilang), NFR-03 (transaksi bersamaan), rollback transaksi, penanganan error |
| QC-04 | Performance Efficiency | Apakah cukup cepat? | NFR-04: waktu muat dashboard < 3 detik (diukur lokal, bukan uji beban) |

### 6.5 Definisi Prioritas, Risk, Severity, dan Status

**Prioritas scenario (kriteria dosen):**

| Prioritas | Arti |
|---|---|
| P0 | Wajib diuji; menyangkut fungsi inti, keamanan, atau integritas data |
| P1 | Penting; diuji setelah seluruh P0 |
| P2 | Pelengkap; diuji bila waktu memungkinkan |

**Risk scenario:** critical, high, medium, low (dampak bisnis jika fungsi tersebut salah).

**Severity bug (hasil Test 1):**

| Severity | Definisi |
|---|---|
| Critical | Data korup/hilang, pelanggaran hak akses, atau fungsi inti tidak dapat dipakai sama sekali |
| Major | Fungsi berjalan tetapi hasilnya salah, atau ada error 500 pada alur yang wajar |
| Minor | Masalah validasi, pesan, atau tampilan yang tidak menghalangi tugas pengguna |
| Trivial | Kosmetik, ejaan, atau label |

**Jenis temuan (hasil Test 1):**

| Jenis | Definisi | Cara Penyelesaian |
|---|---|---|
| Defect | Fitur sudah diimplementasikan, tetapi perilakunya salah atau tidak sesuai kebutuhan | Perbaikan kode |
| Gap kebutuhan | Kebutuhan tertulis di dokumen proyek (Use Case, Scope Statement, Project Charter), tetapi fiturnya belum ada di kode | Implementasi fitur, **atau** pembaruan dokumen kebutuhan (*change request*) bila perbedaan tersebut merupakan keputusan tim yang disengaja |

Severity diberikan dengan definisi yang sama untuk kedua jenis temuan, berdasarkan dampaknya terhadap pengguna dan data.

**Status eksekusi:** Pass, Fail, Not Run (disertai alasan). Gap kebutuhan yang belum diimplementasikan berstatus **Fail**, bukan Not Run.

### 6.6 Bukti Pengujian

| Bukti | Mekanisme |
|---|---|
| Screenshot | Otomatis saat test gagal; dipilih manual untuk alur penting |
| Trace Playwright | Disimpan saat gagal (dapat diputar ulang langkah demi langkah) |
| Laporan HTML/JSON Playwright | Dihasilkan setiap run dan diarsipkan per Test 1/Test 2 |
| Log aplikasi | `storage/logs/laravel.log` (error dan email notifikasi) |
| Kondisi basis data | Kueri baca-saja ke SQLite uji sebelum/sesudah langkah |

Seluruh bukti disimpan di `docs/evidence/` dengan nama yang memuat ID TC.

## 7. Tools dan Lingkungan Pengujian

| ID | Komponen | Spesifikasi | Status |
|---|---|---|---|
| ENV-01 | Sistem operasi | Windows 11 Home Single Language | Siap |
| ENV-02 | PHP / Composer | PHP 8.3.30 (Laragon), Composer 2.8.11 | Siap |
| ENV-03 | Framework | Laravel 13.36.0 | Siap |
| ENV-04 | Node.js | 24.21.0 (catatan: `package.json` meminta 22.x) | Siap, dengan catatan |
| ENV-05 | Server aplikasi | `php artisan serve --env=e2e --port=8010` → `http://127.0.0.1:8010` | Berjalan |
| ENV-06 | Asset frontend | Hasil `npm run build` (`public/build`), bukan Vite dev server | Siap |
| ENV-07 | Basis data uji | SQLite `database/e2e.sqlite`; tidak ada `.env` di folder QA sehingga tidak mungkin jatuh ke koneksi Supabase | Siap |
| ENV-08 | Email | `MAIL_MAILER=log` | Siap |
| ENV-09 | Akun uji | `E2eSeeder` (hanya berjalan di `APP_ENV=e2e` + SQLite): admin, gudang, penjualan, pembelian, nonaktif; kata sandi `password123` | Siap, login terverifikasi |
| ENV-10 | Data dummy | Produk, varian, supplier, stok awal — disusun pada tahap persiapan Test 1 | Belum |
| ENV-11 | Otomasi E2E | `@playwright/test` + Chromium; konfigurasi `playwright.config.js` | Belum dipasang |
| ENV-12 | Test suite bawaan | PHPUnit, SQLite `:memory:` — baseline **57/57 lulus, 319 assertion** (6 Des 2026) | Siap |
| ENV-13 | Kontrol versi | Git worktree `PBL_SIMS_Askara_QA`, branch `qa/e2e-testing` dari `main@fce5a1d` | Siap |

## 8. Jadwal Pengujian

Jadwal di bawah adalah **rencana** dan dapat disesuaikan dengan ketersediaan tim dan mitra (Project Charter §6, catatan jadwal). Rincian aktivitas tiap tahap disusun pada **02_Urutan_Pengujian.md**.

| ID | Tahap | Rencana Waktu | Keluaran |
|---|---|---|---|
| ST-01 | Perencanaan (dokumen 01–05) | 7–9 Desember 2026 | Proposal, urutan, scope, scenario, test case |
| ST-02 | Test 1 — pengujian awal | 10–11 Desember 2026 | `06_Laporan_Test_1.md` + bukti |
| ST-03 | Perbaikan bug | 14–16 Desember 2026 | `07_Tahapan_Perbaikan.md` |
| ST-04 | Test 2 — retest seluruh test case | 17 Desember 2026 | `08_Laporan_Test_2.md` |
| ST-05 | UAT bersama mitra | 18–21 Desember 2026 (bergantung jadwal mitra) | `09_UAT.md` |
| ST-06 | Laporan akhir | 22–23 Desember 2026 | `10_Traceability_Matrix.md`, `Laporan_Testing_Final.pdf` |

## 9. Identifikasi Risiko dan Mitigasi

| ID | Risiko | Kemungkinan | Dampak | Mitigasi |
|---|---|---|---|---|
| RK-01 | Pengujian tanpa sengaja menulis ke basis data produksi Supabase | Rendah | Sangat tinggi | Folder QA tanpa `.env`; server dijalankan `--env=e2e`; seeder dan script Playwright menolak berjalan jika driver bukan SQLite atau host mengandung `supabase` |
| RK-02 | Perbedaan perilaku SQLite dengan PostgreSQL produksi | Sedang | Sedang | Dicatat sebagai batasan (OS-02); fungsi yang bergantung pada `SqlHelper` ditandai di laporan |
| RK-03 | Data antar test saling memengaruhi sehingga hasil tidak stabil | Sedang | Sedang | `migrate:fresh` + seeder sebelum setiap run penuh; data unik per test (prefiks `E2E-<ID TC>`) |
| RK-04 | Rate limit login (5 kali/menit) mengganggu eksekusi berulang | Tinggi | Rendah | Sesi login disimpan sekali per peran (`storageState`); uji rate limit memakai akun khusus |
| RK-05 | Perubahan di `main` selama pengujian membuat Test 1 dan Test 2 tidak sebanding | Sedang | Tinggi | Basis kode dibekukan di `fce5a1d`; hanya perbaikan bug yang tercatat (FIX-xx) yang masuk ke branch QA |
| RK-06 | Perbaikan bug menimbulkan regresi | Sedang | Tinggi | Test 2 menjalankan ulang **seluruh** test case + PHPUnit bawaan |
| RK-07 | Perbaikan memerlukan perubahan skema basis data | Rendah | Tinggi | Dampak dijelaskan dan meminta persetujuan sebelum dikerjakan |
| RK-08 | Mitra tidak tersedia untuk UAT sesuai jadwal | Sedang | Tinggi | Jadwal UAT dikonfirmasi PM sejak awal; jika tidak terlaksana, UAT ditandai **belum dilakukan** — tidak dikarang |
| RK-09 | Data dummy kurang mewakili pola duplikasi riil Accurate | Sedang | Sedang | Data dummy meniru pola nama ganda (mis. varian ukuran berbeda nama); fixture CSV Accurate dibuat dari template resmi aplikasi |
| RK-10 | Fitur yang bergantung layanan eksternal (Supabase Storage, SMTP) | Tinggi | Rendah | Dikeluarkan dari cakupan (OS-01, OS-03) dengan alasan terbuka |
| RK-11 | Temuan audit kode sebelumnya disalin tanpa verifikasi | Sedang | Sedang | Setiap temuan hanya dilaporkan jika terbukti dari eksekusi; sebagian temuan audit lama sudah diperbaiki di `main` (mis. rate limit login, `SqlHelper`) |

## 10. Kriteria Keberhasilan

### 10.1 Kriteria Masuk (Entry Criteria) Test 1

| ID | Kriteria |
|---|---|
| EN-01 | Dokumen 01–05 disetujui |
| EN-02 | Aplikasi berjalan di `http://127.0.0.1:8010` dengan `APP_ENV=e2e` dan SQLite |
| EN-03 | Akun lima kondisi (4 peran + nonaktif) dan data dummy tersedia |
| EN-04 | Playwright terpasang dan satu smoke test lulus |
| EN-05 | Test suite PHPUnit bawaan lulus sebagai baseline |

### 10.2 Kriteria Keluar (Exit Criteria) dan Keberhasilan Pengujian

Diturunkan dari kriteria penerimaan deliverable "Laporan Pengujian" pada Scope Statement dan kriteria sukses Project Charter §4. Angka ambang adalah **usulan** dan perlu disetujui.

| ID | Kriteria | Acuan |
|---|---|---|
| EX-01 | Setiap FR-01 s.d. FR-16 memiliki minimal satu test scenario tertulis; FR yang tidak dapat diuji dinyatakan beserta alasannya | Scope Statement |
| EX-02 | 100% test case P0 dieksekusi (status Pass atau Fail, bukan Not Run tanpa alasan) | Kriteria dosen (P0) |
| EX-03 | Tidak ada bug **Critical** yang masih terbuka pada Test 2 | Scope Statement ("tidak ada bug kritis yang belum diperbaiki") |
| EX-04 | Setiap bug yang diperbaiki dibuktikan oleh retest; persentase Pass Test 2 ≥ 95% dari test case yang dieksekusi | Prompt kerja, usulan ambang |
| EX-05 | Test suite PHPUnit bawaan tetap lulus setelah perbaikan (tidak ada regresi) | Prompt kerja |
| EX-06 | Waktu muat dashboard < 3 detik pada lingkungan uji | Project Charter §4 butir 6, NFR-04 |
| EX-07 | UAT dilaksanakan bersama perwakilan Staff Gudang, Penjualan, dan Pembelian; hasil direkap dari jawaban nyata dan ditandatangani mitra | Project Charter §4 butir 5, Scope Statement |
| EX-08 | Traceability matrix menghubungkan TS → TC → Test 1 → FIX → Test 2 tanpa ID yang terputus | Kriteria dosen (traceability) |

## 11. Batasan Pengujian

| ID | Batasan | Konsekuensi |
|---|---|---|
| BT-01 | Pengujian dilakukan pada SQLite lokal, bukan PostgreSQL produksi | Bug yang hanya muncul di PostgreSQL mungkin tidak terdeteksi |
| BT-02 | Unggah gambar varian tidak diuji karena bergantung pada Supabase Storage | Fitur gambar varian berstatus "di luar cakupan" |
| BT-03 | Email diverifikasi melalui log, bukan kotak masuk nyata | Keterkiriman lewat SMTP tidak terbukti |
| BT-04 | Performa hanya diukur pada mesin lokal untuk satu pengguna | Tidak mewakili beban produksi |
| BT-05 | Concurrency diuji dengan dua permintaan paralel, bukan beban tinggi | Hanya membuktikan penguncian dasar (NFR-03) |
| BT-06 | Pengujian dilakukan pada peramban Chromium desktop | Kompatibilitas peramban lain dan tampilan mobile tidak dijamin |
| BT-07 | UAT bergantung pada ketersediaan mitra | Jika tidak terlaksana, dinyatakan belum dilakukan |

## 12. Lampiran A — Daftar Kebutuhan Fungsional (Acuan Traceability)

Diambil dari Model Kebutuhan (Use Case) `M06c_UseCase.pdf`, karena dokumen SKPL lengkap tidak tersedia di repositori.

| ID | Kebutuhan | Aktor | Fitur Terkait |
|---|---|---|---|
| FR-01 | Login | Semua peran | F-01, F-02 |
| FR-02 | Mengelola akun pengguna: tambah, ubah, nonaktifkan | Admin | F-01 (tambah), F-19 (ubah/nonaktifkan — gap) |
| FR-03 | Mengelola produk induk dan varian | Admin | F-05, F-06 |
| FR-04 | Mengoreksi nama produk/varian | Admin, Staff Gudang | F-07 |
| FR-05 | Mencatat log perubahan nama (ProductRenameLog) | Otomatis | F-07 |
| FR-06 | Penggabungan item duplikat + ProductMergeLog. **Diperbarui CR-01:** penggabungan dilakukan langsung oleh Admin; Staff Gudang memberi masukan di luar sistem | Admin | F-08 |
| FR-07 | Mengatur reorder point per varian | Admin (implementasi: Staff Pembelian) | F-14 |
| FR-08 | Mencatat stok masuk | Staff Gudang | F-12 |
| FR-09 | Melakukan stock opname | Staff Gudang | F-13 |
| FR-10 | Notifikasi stok menipis / mencapai reorder point | Staff Gudang, Staff Pembelian, otomatis | F-14, F-17 |
| FR-11 | Riwayat pergerakan stok | Staff Gudang, otomatis | F-11 |
| FR-12 | Mencatat transaksi penjualan dan mengurangi stok varian yang tepat | Staff Penjualan | F-10 |
| FR-13 | Mencari produk/varian dan melihat stok tersedia | Staff Penjualan | F-05, F-10, F-11 |
| FR-14 | Mengajukan PO ke supplier dan mencatat kedatangan barang | Staff Pembelian | F-12, F-15, F-16 |
| FR-15 | Dashboard konsolidasi | Admin | F-03 |
| FR-16 | Laporan penjualan per produk/varian dan tren | Admin | F-10 |

| ID | Kebutuhan Non-Fungsional | Sumber |
|---|---|---|
| NFR-02 | Audit trail tidak boleh menghilangkan histori transaksi asli | Scope Statement |
| NFR-03 | Pencatatan stok konsisten saat transaksi bersamaan (mencegah race condition) | Project Charter §8 |
| NFR-04 | Waktu muat dashboard < 3 detik | Project Charter §4 |

**Perbedaan awal antara kebutuhan dan implementasi.** Daftar ini berasal dari pembacaan kode dan **belum** merupakan hasil pengujian. Setiap gap akan dibuatkan test case pada Tahap 6 dan baru dinyatakan sebagai temuan setelah dibuktikan pada Test 1.

| ID | Kebutuhan | Kondisi Kode | Rencana Penyelesaian | Status Keputusan |
|---|---|---|---|---|
| GAP-01 | FR-02 ubah & nonaktifkan akun | Hanya `GET/POST /signup` (admin). Kolom `users.is_active` dan penolakan akun nonaktif di `RoleMiddleware.php:21-29` sudah ada; yang belum ada hanya halaman dan route kelola akun | Implementasi fitur (tanpa perubahan skema basis data) | Diperbaiki di kode (FIX-01) |
| GAP-02 | FR-06 "diajukan Staff Gudang, disetujui Admin" | Merge langsung oleh Admin, tanpa alur pengajuan | Pembaruan Use Case (CR-01) | **Ditutup** — kebutuhan diubah oleh CR-01 (6 Des 2026) |
| GAP-03 | FR-07 reorder point diatur Admin | Route `PUT /reorder` untuk Staff Pembelian (Admin juga lolos karena superuser) | Penyesuaian hak akses **atau** pembaruan Use Case bila aktor saat ini disengaja | Menunggu keputusan tim |

**Change Request (perubahan kebutuhan setelah Test 1):**

| ID | Kebutuhan | Perubahan | Alasan | Disetujui | Dampak Pengujian |
|---|---|---|---|---|---|
| CR-01 | FR-06 | Penggabungan item duplikat dilakukan langsung oleh Admin; alur "Staff Gudang mengajukan, Admin menyetujui" dihapus dari Use Case | Keputusan pemilik proyek: alur saat ini disengaja | Pemilik proyek, 6 Des 2026 | TC-167 (MRG-010) dibatalkan; GAP-02 ditutup |
| CR-02 | FR-02 (AKUN-005) | Pengaman "Admin tidak dapat menonaktifkan akunnya sendiri" **bukan** kebutuhan | Keputusan pemilik proyek. Risiko diterima: bila satu-satunya Admin menonaktifkan akunnya, pemulihan melalui basis data | Pemilik proyek, 6 Des 2026 | TC-037 (AKUN-005) dibatalkan |

Dokumen Use Case tim (`M06c_UseCase`) perlu diperbarui sesuai CR-01 oleh tim proyek.

## 13. Persetujuan

| Pihak | Nama | Peran | Tanda Tangan | Tanggal |
|---|---|---|---|---|
| Project Manager | Anindya Naura Putri Azzahra | Project Manager Kelompok 5 | | |
| QA Tester | Narendra Daniswara Alamsyah | Penanggung jawab pengujian | | |
| Dosen Pengampu | Dr. Rakhmat Arianto, S.ST., M.Kom. | Dosen Penjaminan Mutu Perangkat Lunak | | |

## Riwayat Perubahan

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 6 Desember 2026 | Draf awal |
| 1.2 | 6 Desember 2026 | Setelah Test 1: CR-01 (FR-06 merge oleh Admin) dan CR-02 (AKUN-005 bukan kebutuhan); status GAP-01 diperbaiki (FIX-01), GAP-02 ditutup (FIX-04) |
| 1.1 | 6 Desember 2026 | FR-02 (ubah/nonaktifkan akun) dipindah dari Out of Scope ke In Scope sebagai F-19; ditambahkan jenis temuan *Defect* dan *Gap kebutuhan*; gap kebutuhan berstatus Fail pada Test 1 dan diuji ulang dengan test case yang sama pada Test 2; tabel GAP diberi rencana penyelesaian; batasan BT-07 lama (FR-02) dihapus sehingga BT-08 menjadi BT-07 |
