# 03 — Scope Pengujian

**LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA**

| Atribut | Keterangan |
|---|---|
| ID Dokumen | PRJ-01 / Dokumen 03 |
| Versi | 1.0 (draf, menunggu persetujuan) |
| Tanggal | 6 Desember 2026 |
| Versi kode | `main@fce5a1d` (branch kerja `qa/e2e-testing`) |
| Acuan | `01_Proposal_Project_Charter.md` v1.1 (§4, Lampiran A); `02_Urutan_Pengujian.md`; kriteria dosen (bagian Cakupan) |

---

## 1. Dasar Penentuan Prioritas dan Urutan

### 1.1 Prioritas

Prioritas ditentukan dari empat pertimbangan: **dampak bisnis**, **risiko keamanan**, **integritas data**, dan **fungsi utama aplikasi** (tujuan proyek pada Project Charter §3).

| Prioritas | Kriteria | Padanan Kriteria Dosen |
|---|---|---|
| Critical | Kesalahan langsung merusak/menghilangkan data stok, harga pokok, atau histori transaksi; atau membuka akses di luar hak; atau menggagalkan tujuan utama proyek (induk-varian, rename, merge) | Sebagian besar scenario P0, risk critical |
| High | Fungsi inti harian pengguna; kesalahan menghasilkan data/keputusan yang salah tetapi dapat dikoreksi | P0/P1, risk high |
| Medium | Fungsi pendukung, laporan, dan notifikasi; kesalahan mengganggu tetapi tidak merusak data | P1/P2, risk medium |
| Low | Fungsi kosmetik/pelengkap atau pemeriksaan kebersihan aplikasi | P2, risk low |

Prioritas scope berlaku untuk modul secara keseluruhan. Setiap scenario di dalam modul tetap mendapat prioritas P0/P1/P2 sendiri pada `04_Test_Scenario.md`; misalnya modul Low dapat memiliki scenario keamanan P0.

### 1.2 Urutan Pengujian

Urutan eksekusi **tidak sama** dengan urutan prioritas. Urutan disusun berdasarkan **ketergantungan data**: modul yang menghasilkan data diuji lebih dahulu agar modul berikutnya memakai data yang sudah terverifikasi.

```text
Autentikasi & Hak Akses ─► Master Data (produk, varian, supplier) ─► Pengadaan (PO, stok masuk)
   ─► Transaksi (penjualan, opname) ─► Pemantauan (riwayat, reorder, notifikasi)
   ─► Konsolidasi data (rename, merge, migrasi Accurate) ─► Ringkasan (dashboard, PDF)
   ─► Pelengkap ─► Integrasi lintas modul & concurrency
```

Rename dan merge sengaja diuji **setelah** transaksi tersedia, karena tujuan utamanya (NFR-02) adalah membuktikan histori transaksi tetap utuh setelah nama diubah atau varian digabung.

Validasi form dan penanganan kesalahan tidak dijadikan modul tersendiri; keduanya diuji di dalam setiap modul melalui scenario berkategori *negatif* dan *boundary*.

## 2. In Scope

| ID | Modul/Fitur | Kategori | Alasan | Prioritas | Urutan Pengujian |
|---|---|---|---|---|---|
| SC-01 | Autentikasi: login, logout, rate limit 5×/menit, akun nonaktif, tambah akun oleh Admin (F-01; FR-01, FR-02) | Keamanan | Gerbang seluruh sistem; kegagalan membuka akses tanpa hak. Prasyarat semua modul lain | Critical | 1 |
| SC-02 | Hak akses berbasis peran: penolakan server (403/302) dan kesesuaian menu/tombol dengan izin route, untuk tamu, akun nonaktif, dan 4 peran (F-02; FR-01) | Keamanan | Scope Statement mensyaratkan akses di luar hak ditolak, bukan hanya disembunyikan. Matriks ini dipakai ulang oleh seluruh modul | Critical | 2 |
| SC-03 | Manajemen akun: ubah dan nonaktifkan akun (F-19; FR-02) — **gap kebutuhan** | Keamanan / Gap kebutuhan | Tanpa fitur ini Admin tidak dapat mencabut akses pegawai yang keluar; diharapkan Fail pada Test 1 | High | 3 |
| SC-04 | Master produk induk: tambah, ubah, lihat, cari, hapus, larangan hapus produk bertransaksi (F-05; FR-03, FR-13) | Fungsional inti | Struktur induk-varian adalah tujuan utama proyek; sumber data seluruh modul | High | 4 |
| SC-05 | Varian produk: tambah, ubah, hapus, SKU unik, satuan, harga, stok awal — **tanpa unggah gambar** (F-06; FR-03) | Fungsional inti | Varian adalah satuan stok dan penjualan; kesalahan SKU/harga merambat ke seluruh transaksi | High | 5 |
| SC-06 | Supplier: tambah, ubah, cari, filter status, nonaktifkan, aktifkan kembali, nama ganda ditolak (F-16; FR-14) | Fungsional pendukung | Prasyarat PO dan stok masuk; dampaknya terbatas pada data master | Medium | 6 |
| SC-07 | Purchase Order: draft, ubah, hapus draft, kirim (`ordered`), tutup (`closed_partial`), batal, filter (F-15; FR-14) | Fungsional inti / Transisi status | Alur pengadaan dengan banyak status; salah transisi menyebabkan barang diterima pada PO yang tidak sah | High | 7 |
| SC-08 | Stok masuk dan penerimaan barang: dengan/tanpa PO, penerimaan sebagian, harga beli dan harga pokok rata-rata (WAC), daftar dan detail penerimaan, void penerimaan (F-12; FR-08, FR-14) | Integritas data | Menambah stok dan mengubah harga pokok; void harus mengembalikan keduanya dengan benar | Critical | 8 |
| SC-09 | Penjualan POS: cari varian, keranjang, pembayaran, pajak dan pembulatan, stok berkurang, stok tidak cukup ditolak, riwayat, detail, pembatalan mengembalikan stok (F-10; FR-12, FR-13, FR-16) | Integritas data / Fungsional inti | Transaksi harian dengan dampak langsung pada stok dan pendapatan | Critical | 9 |
| SC-10 | Stock opname: buat draft, ubah, hapus draft, selesaikan, selisih fisik vs sistem menyesuaikan stok dan tercatat (siapa, kapan, berapa) (F-13; FR-09) | Integritas data | Satu-satunya cara mengoreksi saldo stok; kesalahan langsung mengubah stok tanpa transaksi nyata | High | 10 |
| SC-11 | Daftar stok dan riwayat pergerakan stok: filter jenis, tanggal, pencarian nomor dokumen (F-11; FR-11, FR-13) | Fungsional inti / Audit | Jejak audit semua perubahan stok; dipakai untuk memverifikasi SC-08 s.d. SC-10 | High | 11 |
| SC-12 | Reorder point: daftar varian di bawah batas, ubah reorder point oleh Staff Pembelian, validasi nilai (F-14; FR-07, FR-10) | Fungsional pendukung | Mendukung keputusan restock; kesalahan tidak merusak data transaksi | Medium | 12 |
| SC-13 | Notifikasi stok menipis melalui email setelah penjualan, opname, penerimaan, dan void — diverifikasi melalui log (F-17; FR-10) | Fungsional pendukung | Dipicu dari empat modul (`StockAlertService`); penerima harus pengguna yang berhak | Medium | 13 |
| SC-14 | Koreksi nama produk dan varian oleh Staff Gudang, pencatatan `product_rename_logs`, histori transaksi tetap tersambung (F-07; FR-04, FR-05, NFR-02) | Integritas data / Audit trail | Masalah utama mitra adalah nama item yang tidak bisa dikoreksi; audit trail wajib lengkap | Critical | 14 |
| SC-15 | Penggabungan (merge) varian: stok pindah ke target, varian sumber berstatus `merged`, `product_merge_logs`, histori tetap utuh (F-08; FR-06, NFR-02) | Integritas data / Audit trail | Tujuan utama proyek (±200 entri → ±100 barang riil); kesalahan menghilangkan stok atau histori | Critical | 15 |
| SC-16 | Migrasi data Accurate: template, impor CSV, petakan, lepas, verifikasi, verifikasi massal, tolak, buka ulang, buat varian dari item (F-09) | Integritas data / Konversi data | Deliverable migrasi data mitra; angka stok/harga hasil impor harus sesuai sumber | High | 16 |
| SC-17 | Dashboard konsolidasi: ringkasan stok, penjualan, produk terlaris, statistik pembersihan data, filter tanggal, waktu muat < 3 detik (F-03; FR-15, NFR-04) | Laporan / Kinerja | Angka harus sama dengan modul sumber; diuji setelah data transaksi tersedia | Medium | 17 |
| SC-18 | Ekspor PDF: laporan penjualan, riwayat stok, penerimaan barang, stock opname, purchase order — isi sesuai data, termasuk status batal/void (F-10, F-11, F-12, F-13, F-15; FR-16) | Laporan | Dokumen yang dicetak/diserahkan ke pihak lain; kesalahan isi menyesatkan tetapi tidak merusak data | Medium | 18 |
| SC-19 | Profil pengguna: lihat dan ubah profil sendiri (F-04) | Pendukung | Fungsi pelengkap; tetap diperiksa agar tidak dapat mengubah peran/status sendiri | Low | 19 |
| SC-20 | Ganti bahasa antarmuka (route `/locale/{locale}`) (F-01) | Pendukung | Fungsi kosmetik | Low | 20 |
| SC-21 | Route template bawaan (`/calendar`, `/alerts`, `/blank`, dan 10 lainnya): hanya pemeriksaan akses (F-18) | Keamanan / Kebersihan aplikasi | Halaman bawaan template masih terbuka untuk semua pengguna login; bukan fitur bisnis | Low | 21 |
| SC-22 | Integrasi lintas modul (alur end-to-end), mis. stok masuk → penjualan → pembatalan → opname → riwayat stok; PO → penerimaan sebagian → void → status PO; transaksi → rename/merge → histori | Integritas data / Integrasi | Kriteria dosen mensyaratkan keterkaitan antar modul; membuktikan saldo akhir benar setelah rangkaian transaksi | Critical | 22 |
| SC-23 | Transaksi bersamaan: dua checkout atas stok terakhir, dua penerimaan/void bersamaan, dua penyelesaian opname bersamaan (NFR-03) | Reliability / Concurrency | Risiko utama pada Project Charter §8; stok tidak boleh negatif atau terhitung ganda | High | 23 |

## 3. Out of Scope

| ID | Modul/Fitur | Kategori | Alasan | Prioritas | Urutan Pengujian |
|---|---|---|---|---|---|
| SC-24 | Unggah, ganti, dan hapus gambar varian | Ditunda — ketergantungan eksternal | `ProductVariantController.php:292` selalu mengirim berkas ke Supabase Storage; pengujian dilarang menyentuh layanan Supabase (Dokumen 01, OS-01) | — | Tidak diuji |
| SC-25 | Perilaku khusus PostgreSQL (`ilike`, sensitivitas huruf, tipe numerik) | Batasan lingkungan | Pengujian memakai SQLite terisolasi; produksi memakai PostgreSQL (OS-02) | — | Tidak diuji |
| SC-26 | Pengiriman email melalui SMTP nyata | Batasan lingkungan | `MAIL_MAILER=log`; yang diuji hanya isi dan penerima email (OS-03). Pemicu notifikasi tetap diuji di SC-13 | — | Tidak diuji |
| SC-27 | Uji beban dan stres; pengukuran kinerja di server produksi | Di luar cakupan engagement | Belum ada ambang beban yang disepakati; kinerja hanya diukur untuk NFR-04 di lingkungan lokal (OS-04) | — | Tidak diuji |
| SC-28 | Deployment, hosting, domain, dan konfigurasi produksi | Di luar cakupan engagement | Konfigurasi produksi tidak boleh diubah (OS-05) | — | Tidak diuji |
| SC-29 | Payment gateway, akuntansi/pajak penuh, aplikasi mobile native, integrasi e-commerce | Exclusions proyek | Dikecualikan pada Scope Statement (OS-06) | — | Tidak diuji |
| SC-30 | Kompatibilitas peramban selain Chromium dan tampilan pada perangkat mobile | Batasan lingkungan | Pengujian otomatis hanya memakai Chromium desktop (Dokumen 01, BT-06) | — | Tidak diuji |
| SC-31 | Fungsi konten halaman template bawaan (kalender, grafik contoh, galeri UI) | Bukan fitur bisnis | Halaman bawaan template, bukan bagian kebutuhan; hanya aksesnya yang diuji pada SC-21 | — | Tidak diuji |

## 4. Ringkasan Cakupan

| Indikator | Jumlah |
|---|---:|
| Butir In Scope | 23 |
| — Critical (SC-01, 02, 08, 09, 14, 15, 22) | 7 |
| — High (SC-03, 04, 05, 07, 10, 11, 16, 23) | 8 |
| — Medium (SC-06, 12, 13, 17, 18) | 5 |
| — Low (SC-19, 20, 21) | 3 |
| Butir Out of Scope | 8 |
| Kebutuhan fungsional tercakup | FR-01 s.d. FR-16 (16 dari 16) |
| Kebutuhan non-fungsional tercakup | NFR-02, NFR-03, NFR-04 |

### 4.1 Pemetaan Kebutuhan ke Scope

| Kebutuhan | Butir Scope |
|---|---|
| FR-01 Login | SC-01, SC-02 |
| FR-02 Kelola akun | SC-01 (tambah), SC-03 (ubah/nonaktifkan — gap) |
| FR-03 Produk induk & varian | SC-04, SC-05 |
| FR-04 Koreksi nama | SC-14 |
| FR-05 ProductRenameLog | SC-14 |
| FR-06 Merge + ProductMergeLog | SC-15 |
| FR-07 Reorder point per varian | SC-12 |
| FR-08 Stok masuk | SC-08 |
| FR-09 Stock opname | SC-10 |
| FR-10 Notifikasi stok menipis | SC-12, SC-13 |
| FR-11 Riwayat pergerakan stok | SC-11 |
| FR-12 Transaksi penjualan | SC-09 |
| FR-13 Cari produk & lihat stok | SC-04, SC-09, SC-11 |
| FR-14 PO & kedatangan barang | SC-06, SC-07, SC-08 |
| FR-15 Dashboard | SC-17 |
| FR-16 Laporan penjualan | SC-09, SC-18 |
| NFR-02 Histori tidak hilang | SC-14, SC-15, SC-22 |
| NFR-03 Transaksi bersamaan | SC-23 |
| NFR-04 Dashboard < 3 detik | SC-17 |

### 4.2 Pemetaan ke Karakteristik Mutu (ISO/IEC 25010)

| Karakteristik | Butir Scope |
|---|---|
| QC-01 Functional Suitability | SC-03 s.d. SC-20, SC-22 |
| QC-02 Security | SC-01, SC-02, SC-03, SC-19, SC-21 |
| QC-03 Reliability | SC-08, SC-09, SC-14, SC-15, SC-22, SC-23 |
| QC-04 Performance Efficiency | SC-17 (NFR-04) |

## 5. Catatan

1. Prioritas scope di atas juga menjadi dasar urutan perbaikan pada ST-03, bersama severity hasil Test 1.
2. Butir Out of Scope tidak dihitung sebagai Not Run pada rekap Test 1/Test 2, karena memang tidak dirancang test case-nya. Test case yang dirancang tetapi tidak dapat dijalankan dicatat sebagai Not Run beserta alasannya.
3. Gap kebutuhan GAP-02 (alur pengajuan merge) dan GAP-03 (aktor reorder point) diuji di dalam SC-15 dan SC-12; penyelesaiannya menunggu keputusan tim (Dokumen 01, Lampiran A).
