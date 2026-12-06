# 04 — Test Scenario

**LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA**

| Atribut | Keterangan |
|---|---|
| ID Dokumen | PRJ-01 / Dokumen 04 |
| Versi | 1.0 (draf, menunggu persetujuan) |
| Tanggal | 6 Desember 2026 |
| Versi kode | `main@fce5a1d` (branch kerja `qa/e2e-testing`) |
| Acuan | `03_Scope_Pengujian.md` (SC-01 s.d. SC-23); kriteria dosen `Peta Langkah Scenario EMPEROR.pdf` |

> Dokumen ini adalah **rancangan**. Tidak ada status lulus/gagal di sini. Seluruh nomor baris merujuk ke kode pada commit `fce5a1d`.

---

## 1. Cara Membaca Dokumen

Mengikuti kriteria dosen, scenario disusun bertingkat:

```text
Butir scope (SC-xx) → Calon scenario (KODE-nnn) → Test scenario (TS-xx) → Test case / Peta Langkah (TC-xx, dokumen 05)
```

- **Calon scenario** adalah satu perilaku yang perlu dibuktikan. Setiap calon diberi kategori, risk, prioritas, dan keputusan. Calon yang **selected** akan diturunkan menjadi satu test case pada dokumen 05.
- **Test scenario** mengelompokkan beberapa calon yang menguji satu alur yang sama, lengkap dengan peran, lapis, dan sumber kode.

### 1.1 Atribut

| Atribut | Nilai |
|---|---|
| Kategori | `happy`, `negatif`, `boundary`, `security`, `state` (state transition), `concurrency`, `destruktif`, `integrasi`, `gap` (gap kebutuhan), `kinerja` |
| Risk | `critical`, `high`, `medium`, `low` — dampak bisnis bila perilaku tersebut salah |
| Prioritas | `P0` wajib, `P1` penting, `P2` pelengkap |
| Keputusan | `selected` (diuji), `deferred` (ditunda, beserta alasan), `needs-clarification` (menunggu keputusan tim; tetap dirancang) |
| Peran | Admin, Gudang, Penjualan, Pembelian, Tamu, Nonaktif |
| Lapis | `e2e` (melalui antarmuka), `api` (permintaan HTTP langsung), `api+e2e` |

### 1.2 Kode Fitur

| Kode | Fitur | Scope | Kode | Fitur | Scope |
|---|---|---|---|---|---|
| AUTH | Autentikasi | SC-01 | OPN | Stock opname | SC-10 |
| RBAC | Hak akses | SC-02 | STK | Daftar & riwayat stok | SC-11 |
| AKUN | Manajemen akun (gap) | SC-03 | ROP | Reorder point | SC-12 |
| PRD | Produk induk | SC-04 | NTF | Notifikasi email | SC-13 |
| VAR | Varian produk | SC-05 | RNM | Rename | SC-14 |
| SUP | Supplier | SC-06 | MRG | Merge varian | SC-15 |
| PO | Purchase Order | SC-07 | ACC | Migrasi Accurate | SC-16 |
| RCV | Stok masuk & penerimaan | SC-08 | DSH | Dashboard | SC-17 |
| SAL | Penjualan | SC-09 | PDF | Ekspor PDF | SC-18 |
| PRF | Profil | SC-19 | LOC | Bahasa | SC-20 |
| TPL | Route template | SC-21 | INT | Integrasi lintas modul | SC-22 |
| CON | Concurrency | SC-23 | | | |

---

## 2. Daftar Test Scenario

Kolom *Calon* berisi calon scenario yang dicakup; rinciannya ada di §3.

### 2.1 SC-01 Autentikasi

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-01 | Autentikasi | Pengguna aktif masuk dengan email dan kata sandi benar lalu mendarat di dashboard | happy | Admin, Gudang, Penjualan, Pembelian | e2e | P0 | critical | `AuthController.php:15-44` | FR-01 | AUTH-001, AUTH-002 |
| TS-02 | Autentikasi | Login ditolak untuk kata sandi salah, email tidak terdaftar, isian kosong, dan format email tidak valid | negatif | Tamu | e2e | P0 | critical | `AuthController.php:17-20, 46-50` | FR-01 | AUTH-003 s.d. AUTH-006 |
| TS-03 | Autentikasi | Percobaan login gagal ke-6 dalam satu menit dikunci, termasuk bila kata sandi kemudian benar | security | Tamu | e2e | P0 | critical | `AuthController.php:22-30, 46` | FR-01 | AUTH-007 |
| TS-04 | Autentikasi | Akun nonaktif tidak dapat masuk, dan sesi akun yang dinonaktifkan saat sedang login diakhiri pada permintaan berikutnya | security | Nonaktif | api+e2e | P0 | critical | `AuthController.php:34`; `RoleMiddleware.php:21-29` | FR-01, FR-02 | AUTH-008, AUTH-009 |
| TS-05 | Autentikasi | Logout mengakhiri sesi sehingga halaman terproteksi tidak dapat dibuka lagi; logout hanya melalui POST | security | Semua | api+e2e | P0 | high | `AuthController.php:85-93`; `routes/web.php:48-50` | FR-01 | AUTH-010, AUTH-011 |
| TS-06 | Autentikasi | Tamu yang membuka halaman terproteksi diarahkan ke halaman masuk; pengguna yang sudah login tidak dapat membuka halaman masuk | security | Tamu, Admin | e2e | P0 | high | `routes/web.php:35-46, 113` | FR-01 | AUTH-012, AUTH-013 |
| TS-07 | Autentikasi | Admin menambah akun baru dengan peran tertentu dan akun tersebut langsung dapat dipakai masuk dengan hak sesuai perannya | happy, integrasi | Admin | e2e | P0 | high | `AuthController.php:54-83` | FR-02 | AUTH-014 |
| TS-08 | Autentikasi | Penambahan akun ditolak untuk email ganda, kata sandi kurang dari 8 karakter, konfirmasi tidak cocok, dan peran tidak valid | negatif, boundary | Admin | api+e2e | P1 | medium | `AuthController.php:56-71` | FR-02 | AUTH-015 s.d. AUTH-018 |
| TS-09 | Autentikasi | Selain Admin, tidak ada peran yang dapat membuka atau mengirim formulir tambah akun | security | Gudang, Penjualan, Pembelian | api | P0 | critical | `routes/web.php:53-60` | FR-02 | AUTH-019 |

### 2.2 SC-02 Hak Akses Berbasis Peran

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-10 | Hak akses | Setiap peran mendapat 403 dari server untuk seluruh halaman di luar haknya, dan 200 untuk halaman dalam haknya | security | Semua | api | P0 | critical | `routes/web.php`; `RoleMiddleware.php:31-37` | FR-01 | RBAC-001 s.d. RBAC-005 |
| TS-11 | Hak akses | Menu sidebar hanya menampilkan menu yang boleh dibuka peran tersebut | security | Semua | e2e | P0 | high | `app/Helpers/MenuHelper.php` | FR-01 | RBAC-006 |
| TS-12 | Hak akses | Tombol dan tautan di dalam halaman tidak mengarahkan pengguna ke halaman yang menghasilkan 403 untuk perannya | security | Gudang, Penjualan | e2e | P1 | medium | `StockController.php:183-184, 305-310`; `StockInController.php:181-194`; `resources/views/pages/stock/*.blade.php` | FR-01 | RBAC-007 s.d. RBAC-009 |
| TS-13 | Hak akses | Aksi tulis (PUT/PATCH/POST/DELETE) yang dikirim langsung oleh peran tidak berhak ditolak dan data tidak berubah | security | Gudang, Penjualan, Pembelian | api | P0 | critical | `routes/web.php:206-245`; `RoleMiddleware.php:37` | FR-01 | RBAC-010 s.d. RBAC-013 |

### 2.3 SC-03 Manajemen Akun (Gap Kebutuhan)

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-14 | Manajemen akun | Admin melihat daftar akun beserta peran dan status, lalu mengubah nama, email, dan peran sebuah akun | gap | Admin | e2e | P0 | high | Use Case FR-02; tidak ada route di `routes/web.php` | FR-02 | AKUN-001, AKUN-002 |
| TS-15 | Manajemen akun | Admin menonaktifkan akun sehingga akun tersebut tidak dapat masuk, lalu mengaktifkannya kembali | gap, security | Admin, Nonaktif | e2e | P0 | critical | Use Case FR-02; `RoleMiddleware.php:21-29` | FR-02 | AKUN-003, AKUN-004, AKUN-005 |

### 2.4 SC-04 Master Produk

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-16 | Produk | Admin menambah produk induk dan produk tampil di daftar produk | happy | Admin | e2e | P0 | high | `ProductController.php:72-102` | FR-03 | PRD-001 |
| TS-17 | Produk | Produk ditolak untuk nama kosong, nama yang sudah terdaftar, dan nama lebih dari 255 karakter | negatif, boundary | Admin | api+e2e | P1 | medium | `ProductController.php:79-91` | FR-03 | PRD-002 s.d. PRD-004 |
| TS-18 | Produk | Mengubah kategori, deskripsi, dan status produk tidak mengubah namanya; produk nonaktif hilang dari daftar jual, stok, dan PO | state | Admin, Penjualan | e2e | P1 | high | `ProductController.php:137-160`; `SalesController.php:24-26` | FR-03 | PRD-005, PRD-006 |
| TS-19 | Produk | Produk tanpa riwayat dapat dihapus; produk yang variannya punya stok atau transaksi ditolak dihapus | destruktif | Admin | e2e | P0 | critical | `ProductController.php:162-210`; `Product.php:25-49` | FR-03, NFR-02 | PRD-007, PRD-008 |
| TS-20 | Produk | Pencarian produk menemukan nama produk, nama varian, dan SKU; filter kategori; karakter `%` dan `_` diperlakukan sebagai teks biasa | happy, negatif | Semua | e2e | P1 | medium | `ProductController.php:15-63`; `SqlHelper.php` | FR-13 | PRD-009, PRD-010 |
| TS-21 | Produk | Halaman detail produk menampilkan daftar varian dan riwayat perubahan nama | happy | Semua | e2e | P2 | low | `ProductController.php:104-127` | FR-03, FR-05 | PRD-011 |

### 2.5 SC-05 Varian Produk

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-22 | Varian | Admin menambah varian (tanpa foto) dan varian tersimpan dengan stok awal 0 | happy | Admin | e2e | P0 | high | `ProductVariantController.php:24-101` | FR-03 | VAR-001 |
| TS-23 | Varian | Varian ditolak untuk SKU ganda, nama varian ganda dalam produk yang sama, harga negatif, reorder point negatif atau pecahan, dan satuan kosong | negatif | Admin | api+e2e | P1 | medium | `ProductVariantController.php:32-73` | FR-03 | VAR-002 s.d. VAR-006 |
| TS-24 | Varian | Formulir ubah varian dapat disimpan; nama dan stok tidak dapat diubah lewat formulir ini walaupun dikirim langsung | happy, security | Admin | api+e2e | P0 | critical | `ProductVariantController.php:128-235` (khusus 196, 209-220) | FR-03, FR-04 | VAR-007, VAR-008 |
| TS-25 | Varian | Varian tanpa riwayat dapat dihapus; varian bertransaksi atau yang sudah digabung ditolak | destruktif | Admin | e2e | P0 | critical | `ProductVariantController.php:237-282`; `ProductVariant.php:56-68` | FR-03, NFR-02 | VAR-009 s.d. VAR-011 |
| TS-26 | Varian | Varian yang sudah digabung tidak dapat dibuka untuk diubah | state | Admin | api | P1 | medium | `ProductVariantController.php:119, 144` | FR-06 | VAR-012 |

### 2.6 SC-06 Supplier

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-27 | Supplier | Staff Pembelian menambah dan mengubah data supplier | happy | Pembelian | e2e | P1 | medium | `SupplierController.php:90-170` | FR-14 | SUP-001, SUP-002 |
| TS-28 | Supplier | Supplier ditolak untuk nama ganda (tanpa membedakan huruf besar/kecil dan spasi) dan email tidak valid | negatif | Pembelian | api+e2e | P1 | medium | `SupplierController.php:94-103, 177-198` | FR-14 | SUP-003, SUP-004 |
| TS-29 | Supplier | Supplier dengan PO terbuka tidak dapat dinonaktifkan; supplier nonaktif tidak muncul di formulir PO dan stok masuk; supplier dapat diaktifkan kembali | state, integrasi | Pembelian, Gudang | e2e | P1 | high | `SupplierController.php:201-263`; `PurchaseOrderController.php:649-657`; `StockInController.php:254-257` | FR-14 | SUP-005 s.d. SUP-008 |
| TS-30 | Supplier | Pencarian dan filter status supplier | happy | Pembelian | e2e | P2 | low | `SupplierController.php:11-80` | FR-14 | SUP-009 |

### 2.7 SC-07 Purchase Order

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-31 | Purchase Order | Staff Pembelian membuat PO sebagai draft maupun langsung dikirim, dengan nomor `PO-YYYYMMDD-NNN` | happy | Pembelian | e2e | P0 | high | `PurchaseOrderController.php:490-586, 669-682` | FR-14 | PO-001, PO-002 |
| TS-32 | Purchase Order | PO ditolak untuk daftar varian kosong, varian ganda, jumlah 0, harga negatif, estimasi tiba sebelum tanggal PO, supplier nonaktif, dan varian nonaktif/tergabung | negatif, boundary | Pembelian | api+e2e | P1 | medium | `PurchaseOrderController.php:492-528` | FR-14 | PO-003 s.d. PO-008 |
| TS-33 | Purchase Order | Draft dikirim menjadi `ordered`; pengiriman ditolak bila supplier dinonaktifkan atau varian dinonaktifkan setelah draft dibuat | state | Pembelian | e2e | P0 | high | `PurchaseOrderController.php:324-373` | FR-14 | PO-009, PO-010 |
| TS-34 | Purchase Order | Hanya PO draft yang dapat diubah dan dihapus | state | Pembelian | api+e2e | P0 | high | `PurchaseOrderController.php:163-189, 456-484` | FR-14 | PO-011, PO-012 |
| TS-35 | Purchase Order | PO hanya dapat dibatalkan saat draft/ordered tanpa penerimaan; hanya PO `partial` yang dapat ditutup menjadi `closed_partial` | state | Pembelian | e2e | P0 | high | `PurchaseOrderController.php:376-453` | FR-14 | PO-013 s.d. PO-015 |
| TS-36 | Purchase Order | Daftar PO: pencarian nomor/supplier, filter status dan tanggal, kartu ringkasan | happy | Pembelian | e2e | P2 | low | `PurchaseOrderController.php:20-147` | FR-14 | PO-016 |
| TS-37 | Purchase Order | Harga beli bawaan di formulir PO diambil dari PO sah terakhir, bukan dari draft atau PO batal | integrasi | Pembelian | e2e | P2 | low | `PurchaseOrderController.php:605-619` | FR-14 | PO-017 |

### 2.8 SC-08 Stok Masuk dan Penerimaan Barang

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-38 | Stok masuk | Stok masuk tanpa PO menambah stok, mencatat pergerakan `receipt`, dan menerbitkan nomor `IN-YYYYMMDD-NNN` | happy | Gudang | e2e | P0 | critical | `StockInController.php:281-512` | FR-08 | RCV-001 |
| TS-39 | Stok masuk | Penerimaan dari PO sebagian lalu penuh memperbarui jumlah diterima, status PO (`partial` → `received`), dan harga pokok rata-rata tertimbang | integrasi, state | Gudang, Pembelian | e2e | P0 | critical | `StockInController.php:396-503, 715-726` | FR-08, FR-14 | RCV-002 s.d. RCV-004 |
| TS-40 | Stok masuk | Penerimaan PO ditolak untuk kelebihan kirim tanpa catatan, varian di luar PO, dan PO yang tidak berstatus `ordered`/`partial` | negatif | Gudang | api+e2e | P1 | high | `StockInController.php:181-194, 319-329, 396-429` | FR-14 | RCV-005 s.d. RCV-007 |
| TS-41 | Stok masuk | Stok masuk ditolak untuk daftar kosong, jumlah 0, varian ganda, supplier nonaktif, dan varian nonaktif | negatif, boundary | Gudang | api+e2e | P1 | medium | `StockInController.php:283-301, 338-349, 376-394` | FR-08 | RCV-008 s.d. RCV-010 |
| TS-42 | Stok masuk | Void penerimaan mengurangi stok, mencatat `receipt_void`, menyimpan alasan, menghitung ulang status PO, dan memulihkan harga pokok | state, integrasi | Gudang | e2e | P0 | critical | `StockInController.php:516-707` | FR-08, NFR-02 | RCV-011 s.d. RCV-013 |
| TS-43 | Stok masuk | Void ditolak untuk penerimaan yang sudah dibatalkan, barang yang sudah keluar, dan PO yang sudah ditutup/dibatalkan | negatif | Gudang | e2e | P0 | critical | `StockInController.php:538-583` | FR-08 | RCV-014 s.d. RCV-016 |
| TS-44 | Stok masuk | Daftar dan detail penerimaan barang beserta pencarian | happy | Gudang, Pembelian | e2e | P2 | low | `StockInController.php:21-120` | FR-14 | RCV-017 |

### 2.9 SC-09 Penjualan

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-45 | Penjualan | Checkout mengurangi stok varian yang tepat, mencatat pergerakan `sale`, dan menghitung pajak 11%, pembulatan ke Rp100, serta kembalian di server | happy | Penjualan | e2e | P0 | critical | `SalesController.php:72-279`; `config/sales.php` | FR-12 | SAL-001, SAL-002 |
| TS-46 | Penjualan | Checkout ditolak untuk stok tidak cukup, uang kurang dari total, keranjang kosong, jumlah 0, dan varian nonaktif; jumlah tepat sama dengan stok diterima | negatif, boundary | Penjualan | api+e2e | P0 | critical | `SalesController.php:74-99, 148-162, 199-204` | FR-12 | SAL-003 s.d. SAL-008 |
| TS-47 | Penjualan | Harga dan total dihitung server; nilai harga/total yang dimanipulasi di permintaan tidak dipakai | security | Penjualan | api | P0 | critical | `SalesController.php:164-206` | FR-12 | SAL-009 |
| TS-48 | Penjualan | Riwayat penjualan: pencarian invoice/kasir, filter tanggal, urutan, ringkasan hanya dari transaksi `completed` | happy | Penjualan | e2e | P1 | medium | `SalesController.php:412-556` | FR-16 | SAL-010, SAL-011 |
| TS-49 | Penjualan | Detail transaksi menampilkan item, pajak, pembulatan, pembayaran, dan status | happy | Penjualan | e2e | P1 | medium | `SalesController.php:714-761` | FR-12, FR-16 | SAL-012 |
| TS-50 | Penjualan | Pembatalan mengembalikan stok, mencatat `sale_cancel`, mewajibkan alasan ≥ 5 karakter, tidak dapat diulang, dan mengeluarkan transaksi dari pendapatan | state | Penjualan | e2e | P0 | critical | `SalesController.php:285-410` | FR-12 | SAL-013 s.d. SAL-016 |
| TS-51 | Penjualan | Pembatalan transaksi yang variannya sudah digabung mengembalikan stok ke varian tujuan yang aktif | integrasi | Penjualan, Admin | e2e | P0 | critical | `SalesController.php:317-344` | FR-06, FR-12, NFR-02 | SAL-017 |

### 2.10 SC-10 Stock Opname

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-52 | Opname | Draft opname dapat disimpan, dilanjutkan, dan dihapus tanpa mengubah stok | state | Gudang | e2e | P1 | medium | `StockController.php:795-823, 829-1009` | FR-09 | OPN-001 s.d. OPN-003 |
| TS-53 | Opname | Menyelesaikan opname menyesuaikan stok ke hasil hitung fisik, mencatat `opname_adjustment` hanya untuk varian yang berselisih, dan mencatat petugas serta waktu | happy | Gudang | e2e | P0 | critical | `StockController.php:886-983` | FR-09 | OPN-004, OPN-005 |
| TS-54 | Opname | Penyelesaian ditolak bila ada varian belum dihitung, ada selisih tanpa catatan, hasil hitung negatif, atau varian sudah tidak aktif | negatif | Gudang | api+e2e | P0 | high | `StockController.php:831-903` | FR-09 | OPN-006 s.d. OPN-008 |
| TS-55 | Opname | Opname yang sudah selesai tidak dapat diubah atau dihapus | state | Gudang | api | P0 | high | `StockController.php:653-664, 781-793, 795-803` | FR-09 | OPN-009 |
| TS-56 | Opname | Staff Pembelian dan Penjualan hanya melihat opname selesai; draft tidak dapat dibuka dan filter `?status=draft` tidak berlaku bagi mereka | security | Pembelian, Penjualan | api+e2e | P1 | medium | `StockController.php:548-565, 675-683` | FR-09 | OPN-010, OPN-011 |

### 2.11 SC-11 Daftar dan Riwayat Stok

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-57 | Stok | Daftar stok menampilkan ringkasan tersedia/menipis/habis dan nilai persediaan (stok × harga pokok); varian nonaktif/tergabung tidak tampil; filter dan pencarian | happy | Semua | e2e | P1 | high | `StockController.php:19-161` | FR-13 | STK-001 s.d. STK-003 |
| TS-58 | Stok | Riwayat pergerakan mencatat setiap jenis transaksi dengan stok sebelum/sesudah, petugas, dan nomor dokumen; filter masuk/keluar/penyesuaian tidak tumpang tindih; pencarian nomor dokumen | happy, integrasi | Semua | e2e | P0 | critical | `StockController.php:164-335` | FR-11 | STK-004 s.d. STK-007 |

### 2.12 SC-12 Reorder Point

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-59 | Reorder point | Status habis/menipis/aman sesuai stok dan reorder point; varian yang perlu perhatian tampil paling atas; jumlah peringatan benar | happy | Semua | e2e | P1 | high | `ReorderController.php:15-134` | FR-07, FR-10 | ROP-001, ROP-002 |
| TS-60 | Reorder point | Reorder point dapat diubah; nilai negatif, pecahan, di atas 1.000.000, dan varian nonaktif ditolak | happy, negatif, boundary | Pembelian, Admin | api+e2e | P1 | medium | `ReorderController.php:136-200`; `routes/web.php:206-208` | FR-07 | ROP-003 s.d. ROP-007 |

### 2.13 SC-13 Notifikasi Stok

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-61 | Notifikasi | Email "Stok Habis" terkirim saat stok turun ke 0, hanya kepada Admin, Staff Pembelian, dan Staff Gudang yang aktif | happy, security | Sistem | api | P1 | medium | `StockAlertService.php:15-79, 117-138` | FR-10 | NTF-001, NTF-002 |
| TS-62 | Notifikasi | Email "Perlu Reorder" terkirim saat stok melewati reorder point dan tidak terkirim ulang bila stok sudah di bawah batas | happy, negatif | Sistem | api | P1 | medium | `StockAlertService.php:52-58` | FR-10 | NTF-003, NTF-004 |
| TS-63 | Notifikasi | Email ringkasan penerimaan barang terkirim ke Admin dan Staff Gudang | happy | Sistem | api | P2 | low | `StockAlertService.php:82-115` | FR-10 | NTF-005 |

### 2.14 SC-14 Koreksi Nama (Rename)

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-64 | Rename | Staff Gudang mengubah nama produk induk; nama lama, nama baru, alasan, pengguna, dan waktu tercatat dan tampil di detail produk | happy | Gudang | e2e | P0 | critical | `ProductRenameController.php:15-64` | FR-04, FR-05 | RNM-001 |
| TS-65 | Rename | Nama varian yang sudah bertransaksi diubah; transaksi lama tetap terhubung dan tampil dengan nama terbaru | integrasi | Gudang, Penjualan | e2e | P0 | critical | `ProductRenameController.php:67-135` | FR-04, FR-05, NFR-02 | RNM-002, RNM-003 |
| TS-66 | Rename | Rename ditolak untuk nama sama dengan sebelumnya, nama kosong, nama yang sudah dipakai, dan varian yang sudah digabung | negatif | Gudang | api+e2e | P1 | medium | `ProductRenameController.php:19-40, 73-111` | FR-04 | RNM-004 s.d. RNM-007 |

### 2.15 SC-15 Penggabungan Varian (Merge)

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-67 | Merge | Stok varian sumber dipindah ke varian tujuan; sumber menjadi `merged` dengan stok 0; log merge dan pergerakan `merge_adjustment` tercatat; harga pokok tujuan dihitung rata-rata tertimbang | happy | Admin | e2e | P0 | critical | `ProductVariantMergeController.php:42-282` | FR-06, NFR-02 | MRG-001, MRG-002 |
| TS-68 | Merge | Setelah merge, transaksi lama varian sumber tetap tampil di riwayat; produk terlaris di dashboard menggabungkan penjualan varian sumber dan tujuan | integrasi | Admin, Penjualan | e2e | P0 | critical | `DashboardController.php:129-146`; `StockController.php:164-335` | FR-06, FR-15, NFR-02 | MRG-003, MRG-004 |
| TS-69 | Merge | Merge ditolak bila tujuan ikut dipilih sebagai sumber, satuan berbeda, sumber masih ada di PO terbuka atau draft opname, tujuan tidak aktif, atau produk hanya punya satu varian | negatif | Admin | api+e2e | P0 | high | `ProductVariantMergeController.php:33-37, 63-67, 98-153` | FR-06 | MRG-005 s.d. MRG-009 |
| TS-70 | Merge | Staff Gudang mengajukan penggabungan dan Admin menyetujuinya (alur Use Case) | gap | Gudang, Admin | e2e | P1 | medium | Use Case FR-06; `routes/web.php:103-109` | FR-06 | MRG-010 |

### 2.16 SC-16 Migrasi Data Accurate

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-71 | Migrasi Accurate | Template CSV dapat diunduh; impor CSV valid membentuk batch dengan item berstatus belum dipetakan | happy | Gudang | e2e | P1 | high | `AccurateMigrationController.php:55-98`; `AccurateImporter.php:44-138` | Migrasi | ACC-001, ACC-002 |
| TS-72 | Migrasi Accurate | Impor menolak file identik dan kode ganda; stok negatif/pecahan ditolak; angka berformat ribuan dibaca benar dan `0.500` tidak dibaca sebagai 500 | negatif, boundary | Gudang | e2e | P0 | critical | `AccurateImporter.php:67-105, 388-459` | Migrasi | ACC-003 s.d. ACC-006 |
| TS-73 | Migrasi Accurate | Item dipetakan ke varian, diverifikasi, dibatalkan pemetaannya, ditolak dengan alasan, dan dibuka kembali oleh Admin | state | Gudang, Admin | e2e | P1 | high | `AccurateMigrationController.php:185-457` | Migrasi | ACC-007 s.d. ACC-010 |
| TS-74 | Migrasi Accurate | Admin membuat varian baru dari item Accurate; Staff Gudang tidak dapat melakukannya | happy, security | Admin, Gudang | api+e2e | P1 | medium | `AccurateMigrationController.php:222-305`; `routes/web.php:373-376` | Migrasi, FR-03 | ACC-011, ACC-012 |
| TS-75 | Migrasi Accurate | Verifikasi ditolak bila varian pemetaan sudah nonaktif/tergabung; verifikasi massal melewati item yang tidak memenuhi syarat | negatif | Gudang | e2e | P2 | low | `AccurateMigrationController.php:339-397, 503-521` | Migrasi | ACC-013 |

### 2.17 SC-17 Dashboard

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-76 | Dashboard | Angka dashboard (produk, stok, menipis/habis, penjualan, item tergabung, PO) sama dengan modul sumber; transaksi batal tidak dihitung | integrasi | Admin | e2e | P1 | high | `DashboardController.php:14-172` | FR-15 | DSH-001, DSH-002 |
| TS-77 | Dashboard | Filter tanggal menolak tanggal akhir sebelum tanggal mulai dan rentang lebih dari 90 hari | negatif, boundary | Admin | e2e | P2 | low | `DashboardController.php:19-46` | FR-15 | DSH-003 |
| TS-78 | Dashboard | Dashboard termuat dalam waktu kurang dari 3 detik | kinerja | Admin | e2e | P1 | medium | Project Charter §4 (NFR-04) | NFR-04 | DSH-004 |

### 2.18 SC-18 Ekspor PDF

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-79 | PDF | PDF laporan penjualan terunduh, sesuai filter, dan ringkasannya hanya menghitung transaksi selesai | happy | Penjualan | api | P1 | medium | `SalesController.php:558-712` | FR-16 | PDF-001 |
| TS-80 | PDF | PDF riwayat stok terunduh sesuai filter | happy | Gudang | api | P2 | low | `StockController.php:337-523` | FR-11 | PDF-002 |
| TS-81 | PDF | PDF bukti penerimaan terunduh, termasuk untuk penerimaan yang dibatalkan | happy | Gudang | api | P2 | low | `StockInController.php:122-172` | FR-08 | PDF-003 |
| TS-82 | PDF | PDF opname hanya tersedia untuk opname selesai; draft ditolak | happy, negatif | Gudang | api | P1 | medium | `StockController.php:710-774` | FR-09 | PDF-004, PDF-005 |
| TS-83 | PDF | PDF Purchase Order terunduh dan tidak mencantumkan penerimaan yang dibatalkan | happy | Pembelian | api | P2 | low | `PurchaseOrderController.php:235-321` | FR-14 | PDF-006 |

### 2.19 SC-19 s.d. SC-21 Pelengkap

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-84 | Profil | Pengguna mengubah nama dan emailnya sendiri; email milik pengguna lain ditolak; peran dan status tidak dapat diubah melalui profil | happy, security | Semua | api+e2e | P1 | high | `ProfileController.php:20-41`; `User.php` ($fillable) | — | PRF-001 s.d. PRF-003 |
| TS-85 | Bahasa | Bahasa yang didukung tersimpan dan diterapkan pada halaman berikutnya; kode bahasa tidak dikenal diabaikan | happy, negatif | Semua | e2e | P2 | low | `LocaleController.php:43-54`; `app/Http/Middleware/SetLocale.php` | — | LOC-001, LOC-002 |
| TS-86 | Route template | 13 halaman bawaan template (`/calendar`, `/alerts`, `/blank`, dll.) tidak dapat diakses pengguna sistem karena bukan fitur bisnis | security | Semua | api | P2 | low | `routes/web.php:133-183` | — | TPL-001 |

### 2.20 SC-22 Integrasi Lintas Modul

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-87 | Integrasi | Siklus PO → penerimaan sebagian → penjualan → pembatalan → opname menghasilkan saldo akhir dan riwayat yang konsisten di daftar stok, riwayat stok, reorder, dan dashboard | integrasi | Pembelian, Gudang, Penjualan, Admin | e2e | P0 | critical | `StockInController.php`, `SalesController.php`, `StockController.php` | FR-08, FR-09, FR-11, FR-12, FR-14 | INT-001 |
| TS-88 | Integrasi | Varian yang dibuat dari migrasi Accurate dapat dipakai di stok masuk dan penjualan | integrasi | Admin, Gudang, Penjualan | e2e | P2 | low | `AccurateMigrationController.php:222-305` | Migrasi, FR-08, FR-12 | INT-002 |
| TS-89 | Integrasi | Setelah seluruh rangkaian pengujian, stok setiap varian sama dengan jumlah `qty_change` seluruh pergerakannya dan tidak ada stok negatif | integrasi | Sistem | api | P0 | critical | tabel `product_variants`, `stock_movements` | FR-11, NFR-02 | INT-003 |

### 2.21 SC-23 Transaksi Bersamaan

| ID TS | Modul/Fitur | Deskripsi Skenario | Kategori | Peran | Lapis | Prioritas | Risk | Sumber | Kebutuhan | Calon |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-90 | Concurrency | Dua checkout bersamaan atas stok terakhir: hanya satu yang berhasil dan stok tidak negatif | concurrency | Penjualan | api | P0 | critical | `SalesController.php:104-131, 158-162` | NFR-03 | CON-001 |
| TS-91 | Concurrency | Dua pembatalan bersamaan atas transaksi yang sama hanya mengembalikan stok sekali | concurrency | Penjualan | api | P1 | high | `SalesController.php:297-310` | NFR-03 | CON-002 |
| TS-92 | Concurrency | Dua void bersamaan atas penerimaan yang sama hanya mengurangi stok sekali | concurrency | Gudang | api | P1 | high | `StockInController.php:528-542` | NFR-03 | CON-003 |

> **Catatan concurrency.** SQLite tidak mendukung `SELECT ... FOR UPDATE`; Laravel mengabaikan `lockForUpdate()` pada SQLite dan SQLite mengunci seluruh basis data saat menulis. Hasil TS-90 s.d. TS-92 membuktikan **invarian data** (stok tidak negatif dan tidak terhitung ganda) pada lingkungan uji, tetapi **tidak** membuktikan perilaku penguncian baris pada PostgreSQL produksi (Dokumen 01, BT-01 dan BT-05).

---

## 3. Inventaris Calon Scenario

### 3.1 AUTH — Autentikasi

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| AUTH-001 | Admin masuk dengan kredensial benar dan mendarat di dashboard | happy | critical | P0 | selected | TS-01 |
| AUTH-002 | Staff Gudang, Penjualan, dan Pembelian masuk dan mendarat di dashboard | happy | critical | P0 | selected | TS-01 |
| AUTH-003 | Kata sandi salah ditolak dengan pesan umum (tidak menyebut bagian yang salah) | negatif, security | critical | P0 | selected | TS-02 |
| AUTH-004 | Email yang tidak terdaftar ditolak | negatif | high | P0 | selected | TS-02 |
| AUTH-005 | Email dan kata sandi kosong ditolak oleh server | negatif | medium | P1 | selected | TS-02 |
| AUTH-006 | Format email tidak valid ditolak | negatif | low | P2 | selected | TS-02 |
| AUTH-007 | Gagal 5 kali lalu percobaan ke-6 dikunci walaupun kata sandi benar | security | critical | P0 | selected | TS-03 |
| AUTH-008 | Akun nonaktif tidak dapat masuk | security | critical | P0 | selected | TS-04 |
| AUTH-009 | Sesi akun yang dinonaktifkan saat masih login diakhiri pada permintaan berikutnya | security | critical | P0 | selected | TS-04 |
| AUTH-010 | Setelah logout, dashboard tidak dapat dibuka dan diarahkan ke halaman masuk | security | high | P0 | selected | TS-05 |
| AUTH-011 | `GET /logout` tidak tersedia (logout hanya melalui POST dengan token CSRF) | security | medium | P1 | selected | TS-05 |
| AUTH-012 | Tamu membuka `/stock` diarahkan ke halaman masuk | security | high | P0 | selected | TS-06 |
| AUTH-013 | Pengguna yang sudah login membuka `/signin` diarahkan ke dashboard | happy | low | P2 | selected | TS-06 |
| AUTH-014 | Akun baru buatan Admin dapat masuk dan hanya melihat menu sesuai perannya | happy, integrasi | high | P0 | selected | TS-07 |
| AUTH-015 | Email yang sudah terdaftar ditolak saat menambah akun | negatif | medium | P1 | selected | TS-08 |
| AUTH-016 | Kata sandi 7 karakter ditolak, 8 karakter diterima | boundary | medium | P1 | selected | TS-08 |
| AUTH-017 | Konfirmasi kata sandi yang berbeda ditolak | negatif | medium | P1 | selected | TS-08 |
| AUTH-018 | Peran di luar empat peran resmi ditolak | negatif, security | high | P1 | selected | TS-08 |
| AUTH-019 | Gudang, Penjualan, dan Pembelian mendapat 403 pada `GET` dan `POST /signup` | security | critical | P0 | selected | TS-09 |

### 3.2 RBAC — Hak Akses

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| RBAC-001 | Matriks halaman Staff Penjualan: 200 untuk penjualan dan halaman umum; 403 untuk PO, supplier, stok masuk, kelola opname, kelola produk, rename, migrasi, tambah akun | security | critical | P0 | selected | TS-10 |
| RBAC-002 | Matriks halaman Staff Gudang: 200 untuk stok masuk, opname, rename, migrasi; 403 untuk penjualan, PO, supplier, kelola produk, tambah akun | security | critical | P0 | selected | TS-10 |
| RBAC-003 | Matriks halaman Staff Pembelian: 200 untuk PO, supplier, stok masuk, ubah reorder; 403 untuk penjualan, kelola opname, rename, migrasi, kelola produk, tambah akun | security | critical | P0 | selected | TS-10 |
| RBAC-004 | Admin mendapat 200 untuk seluruh halaman bisnis | security | high | P0 | selected | TS-10 |
| RBAC-005 | Tamu diarahkan ke halaman masuk untuk seluruh halaman terproteksi | security | critical | P0 | selected | TS-10 |
| RBAC-006 | Sidebar tiap peran hanya memuat menu yang dapat dibuka peran tersebut | security | high | P0 | selected | TS-11 |
| RBAC-007 | Staff Penjualan di Riwayat Stok tidak melihat tautan nomor penerimaan yang akan menghasilkan 403 | security | medium | P1 | selected | TS-12 |
| RBAC-008 | Staff Penjualan di Daftar Stok tidak melihat tombol "Catat Stok Masuk" | security | medium | P1 | selected | TS-12 |
| RBAC-009 | Staff Gudang di halaman penerimaan barang tidak melihat tautan ke halaman Purchase Order | security | medium | P1 | selected | TS-12 |
| RBAC-010 | Staff Penjualan mengirim `PUT /reorder` → 403, reorder point tidak berubah | security | critical | P0 | selected | TS-13 |
| RBAC-011 | Staff Gudang mengirim `DELETE /products/{id}` → 403, produk tetap ada | security | critical | P0 | selected | TS-13 |
| RBAC-012 | Staff Pembelian mengirim `PATCH /products/{id}/rename` → 403, nama tidak berubah | security | critical | P0 | selected | TS-13 |
| RBAC-013 | Staff Penjualan mengirim `POST /stock/receipts/{id}/void` → 403, penerimaan tidak batal | security | critical | P0 | selected | TS-13 |

### 3.3 AKUN — Manajemen Akun (Gap Kebutuhan FR-02)

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| AKUN-001 | Admin melihat daftar seluruh akun beserta peran dan status aktif | gap | high | P0 | selected | TS-14 |
| AKUN-002 | Admin mengubah nama, email, dan peran akun lain; perubahan peran langsung memengaruhi hak akses | gap, security | high | P0 | selected | TS-14 |
| AKUN-003 | Admin menonaktifkan akun; akun tersebut tidak dapat masuk | gap, security | critical | P0 | selected | TS-15 |
| AKUN-004 | Admin mengaktifkan kembali akun nonaktif; akun dapat masuk lagi | gap | high | P0 | selected | TS-15 |
| AKUN-005 | Admin tidak dapat menonaktifkan akunnya sendiri sehingga sistem tidak kehilangan seluruh Admin | gap, security | high | P1 | needs-clarification | TS-15 |

> AKUN-005 tidak disebut eksplisit di Use Case; dirancang sebagai pengaman umum dan menunggu keputusan tim apakah menjadi kebutuhan. **Keputusan setelah Test 1 (CR-02, 6 Des 2026): bukan kebutuhan.** TC-037 dibatalkan pada Test 2; isinya tidak diubah agar jejak Test 1 tetap terbaca.

### 3.4 PRD — Produk Induk

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| PRD-001 | Produk baru dengan nama, kategori, deskripsi, status tersimpan dan tampil di daftar | happy | high | P0 | selected | TS-16 |
| PRD-002 | Nama produk kosong ditolak | negatif | medium | P1 | selected | TS-17 |
| PRD-003 | Nama produk yang sudah terdaftar ditolak | negatif | high | P1 | selected | TS-17 |
| PRD-004 | Nama 255 karakter diterima, 256 karakter ditolak | boundary | low | P2 | selected | TS-17 |
| PRD-005 | Mengubah kategori/deskripsi/status tidak mengubah nama produk | state | medium | P1 | selected | TS-18 |
| PRD-006 | Produk berstatus Tidak Aktif tidak muncul di halaman penjualan, daftar stok, dan pilihan varian PO | state, integrasi | high | P1 | selected | TS-18 |
| PRD-007 | Produk tanpa varian bertransaksi dapat dihapus | destruktif | medium | P1 | selected | TS-19 |
| PRD-008 | Produk yang variannya punya stok/riwayat ditolak dihapus dan tetap ada | destruktif | critical | P0 | selected | TS-19 |
| PRD-009 | Pencarian menemukan produk melalui nama produk, nama varian, dan SKU; filter kategori bekerja | happy | medium | P1 | selected | TS-20 |
| PRD-010 | Kata kunci `%` dan `_` tidak menampilkan seluruh produk | negatif | low | P2 | selected | TS-20 |
| PRD-011 | Detail produk menampilkan varian dan riwayat rename | happy | low | P2 | selected | TS-21 |

### 3.5 VAR — Varian Produk

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| VAR-001 | Varian baru tersimpan dengan stok 0 dan tampil di detail produk | happy | high | P0 | selected | TS-22 |
| VAR-002 | SKU yang sudah dipakai varian lain ditolak | negatif | high | P1 | selected | TS-23 |
| VAR-003 | Nama varian ganda dalam produk yang sama ditolak | negatif | medium | P1 | selected | TS-23 |
| VAR-004 | Harga jual negatif ditolak | negatif | medium | P1 | selected | TS-23 |
| VAR-005 | Reorder point negatif atau pecahan ditolak | negatif | low | P2 | selected | TS-23 |
| VAR-006 | Satuan kosong ditolak | negatif | low | P2 | selected | TS-23 |
| VAR-007 | Formulir ubah varian dapat disimpan melalui antarmuka (SKU, satuan, harga, reorder, status) | happy | high | P0 | selected | TS-24 |
| VAR-008 | `PUT` varian yang menyisipkan `name` dan `current_stock` tidak mengubah nama maupun stok, dan tidak melewati log rename | security | critical | P0 | selected | TS-24 |
| VAR-009 | Varian tanpa riwayat dapat dihapus | destruktif | medium | P1 | selected | TS-25 |
| VAR-010 | Varian bertransaksi ditolak dihapus | destruktif | critical | P0 | selected | TS-25 |
| VAR-011 | Varian yang sudah digabung ditolak dihapus | destruktif | high | P1 | selected | TS-25 |
| VAR-012 | Halaman ubah varian yang sudah digabung menghasilkan 404 | state | medium | P1 | selected | TS-26 |
| VAR-013 | Unggah, ganti, dan hapus foto varian | happy | low | P2 | deferred | — |

> VAR-013 ditunda: unggahan foto selalu dikirim ke Supabase Storage (`ProductVariantController.php:292`), sedangkan pengujian dilarang menyentuh Supabase (Dokumen 03, SC-24).

### 3.6 SUP — Supplier

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| SUP-001 | Supplier baru tersimpan dan berstatus aktif | happy | medium | P1 | selected | TS-27 |
| SUP-002 | Data supplier dapat diubah | happy | medium | P1 | selected | TS-27 |
| SUP-003 | Nama supplier ganda ditolak walaupun berbeda huruf besar/kecil atau spasi | negatif | medium | P1 | selected | TS-28 |
| SUP-004 | Email supplier tidak valid ditolak | negatif | low | P2 | selected | TS-28 |
| SUP-005 | Supplier dengan PO draft/ordered/partial tidak dapat dinonaktifkan | state, integrasi | high | P1 | selected | TS-29 |
| SUP-006 | Supplier tanpa PO terbuka berhasil dinonaktifkan | state | medium | P1 | selected | TS-29 |
| SUP-007 | Supplier nonaktif tidak muncul di pilihan supplier PO baru dan stok masuk | integrasi | medium | P1 | selected | TS-29 |
| SUP-008 | Supplier nonaktif dapat diaktifkan kembali dan muncul lagi di pilihan | state | low | P2 | selected | TS-29 |
| SUP-009 | Pencarian dan filter status supplier menampilkan hasil yang sesuai | happy | low | P2 | selected | TS-30 |

### 3.7 PO — Purchase Order

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| PO-001 | PO disimpan sebagai draft dengan nomor `PO-YYYYMMDD-NNN` | happy | high | P0 | selected | TS-31 |
| PO-002 | PO disimpan langsung dengan status `ordered` | happy | high | P0 | selected | TS-31 |
| PO-003 | PO tanpa varian ditolak | negatif | medium | P1 | selected | TS-32 |
| PO-004 | Varian yang sama dipilih dua kali ditolak | negatif | medium | P1 | selected | TS-32 |
| PO-005 | Jumlah pesanan 0 ditolak, 1 diterima | boundary | medium | P1 | selected | TS-32 |
| PO-006 | Harga beli negatif ditolak | negatif | medium | P1 | selected | TS-32 |
| PO-007 | Estimasi tiba sebelum tanggal PO ditolak | negatif | low | P2 | selected | TS-32 |
| PO-008 | Supplier nonaktif atau varian nonaktif/tergabung ditolak oleh server | negatif | high | P1 | selected | TS-32 |
| PO-009 | Draft dikirim dan berstatus `ordered` | state | high | P0 | selected | TS-33 |
| PO-010 | Draft tidak dapat dikirim bila supplier dinonaktifkan setelah draft dibuat | state | high | P0 | selected | TS-33 |
| PO-011 | PO non-draft tidak dapat diubah (halaman dan `PUT`) | state | high | P0 | selected | TS-34 |
| PO-012 | Draft dapat dihapus; PO non-draft tidak dapat dihapus | destruktif | high | P0 | selected | TS-34 |
| PO-013 | PO `ordered` tanpa penerimaan dapat dibatalkan | state | medium | P1 | selected | TS-35 |
| PO-014 | PO yang sudah menerima barang tidak dapat dibatalkan | state | high | P0 | selected | TS-35 |
| PO-015 | PO `partial` dapat ditutup menjadi `closed_partial`; PO berstatus lain ditolak | state | high | P0 | selected | TS-35 |
| PO-016 | Daftar PO: pencarian, filter status/tanggal, dan kartu ringkasan sesuai | happy | low | P2 | selected | TS-36 |
| PO-017 | Harga beli bawaan berasal dari PO sah terakhir, bukan draft/batal | integrasi | low | P2 | selected | TS-37 |
| PO-018 | Nomor PO ke-1000 dalam satu hari tetap unik | boundary | low | P2 | deferred | — |

> PO-018 ditunda: membutuhkan 1.000 PO dalam satu hari; biaya penyiapan data tidak sebanding dengan risikonya untuk volume usaha mitra.

### 3.8 RCV — Stok Masuk dan Penerimaan Barang

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| RCV-001 | Stok masuk tanpa PO menambah stok dan mencatat pergerakan `receipt` | happy | critical | P0 | selected | TS-38 |
| RCV-002 | Penerimaan sebagian dari PO: jumlah diterima bertambah dan status PO `partial` | integrasi, state | critical | P0 | selected | TS-39 |
| RCV-003 | Penerimaan sisa PO: status PO menjadi `received` | state | high | P0 | selected | TS-39 |
| RCV-004 | Harga pokok setelah penerimaan PO sama dengan rata-rata tertimbang (contoh: stok 10 @Rp1.000 + 10 @Rp2.000 → Rp1.500) | integrasi | critical | P0 | selected | TS-39 |
| RCV-005 | Kelebihan kirim tanpa catatan ditolak; dengan catatan diterima | negatif | medium | P1 | selected | TS-40 |
| RCV-006 | Varian yang tidak ada di PO ditolak | negatif | high | P1 | selected | TS-40 |
| RCV-007 | Formulir penerimaan untuk PO draft/batal/tertutup dialihkan dengan pesan kesalahan | negatif | medium | P1 | selected | TS-40 |
| RCV-008 | Stok masuk tanpa varian ditolak | negatif | low | P2 | selected | TS-41 |
| RCV-009 | Jumlah 0 ditolak, 1 diterima | boundary | medium | P1 | selected | TS-41 |
| RCV-010 | Supplier nonaktif atau varian nonaktif ditolak oleh server | negatif | medium | P1 | selected | TS-41 |
| RCV-011 | Void mengurangi stok sebesar jumlah penerimaan dan mencatat `receipt_void` | state | critical | P0 | selected | TS-42 |
| RCV-012 | Void tanpa alasan ditolak; alasan tersimpan beserta pengguna dan waktu | negatif | medium | P1 | selected | TS-42 |
| RCV-013 | Void penerimaan PO mengembalikan jumlah diterima, status PO, dan harga pokok ke nilai sebelum penerimaan | integrasi | critical | P0 | selected | TS-42 |
| RCV-014 | Penerimaan yang sudah dibatalkan tidak dapat dibatalkan lagi | state | high | P0 | selected | TS-43 |
| RCV-015 | Void ditolak bila sebagian barang sudah terjual (stok kurang dari jumlah penerimaan) | negatif | critical | P0 | selected | TS-43 |
| RCV-016 | Void ditolak bila PO sudah `closed_partial` atau `cancelled` | negatif | high | P1 | selected | TS-43 |
| RCV-017 | Daftar dan detail penerimaan tampil; pencarian nomor dokumen bekerja | happy | low | P2 | selected | TS-44 |

### 3.9 SAL — Penjualan

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| SAL-001 | Checkout mengurangi stok varian yang dijual dan mencatat pergerakan `sale` | happy | critical | P0 | selected | TS-45 |
| SAL-002 | Subtotal, pajak 11%, pembulatan ke Rp100, total, dan kembalian sesuai perhitungan | happy | critical | P0 | selected | TS-45 |
| SAL-003 | Jumlah melebihi stok ditolak dan stok tidak berubah | negatif | critical | P0 | selected | TS-46 |
| SAL-004 | Uang diterima kurang dari total ditolak | negatif | high | P0 | selected | TS-46 |
| SAL-005 | Keranjang kosong ditolak | negatif | medium | P1 | selected | TS-46 |
| SAL-006 | Jumlah 0 ditolak | boundary | medium | P1 | selected | TS-46 |
| SAL-007 | Varian nonaktif ditolak oleh server | negatif | high | P1 | selected | TS-46 |
| SAL-008 | Jumlah tepat sama dengan stok diterima dan stok menjadi 0 | boundary | high | P0 | selected | TS-46 |
| SAL-009 | `unit_price`/`total_amount` yang disisipkan di permintaan tidak memengaruhi total tersimpan | security | critical | P0 | selected | TS-47 |
| SAL-010 | Riwayat: pencarian invoice/kasir, filter tanggal, dan urutan bekerja | happy | medium | P1 | selected | TS-48 |
| SAL-011 | Ringkasan riwayat tidak menghitung transaksi yang dibatalkan | integrasi | high | P1 | selected | TS-48 |
| SAL-012 | Detail transaksi menampilkan item, pajak, pembulatan, pembayaran, dan status | happy | medium | P1 | selected | TS-49 |
| SAL-013 | Pembatalan mengembalikan stok dan mencatat `sale_cancel` | state | critical | P0 | selected | TS-50 |
| SAL-014 | Alasan pembatalan kurang dari 5 karakter ditolak | boundary | low | P2 | selected | TS-50 |
| SAL-015 | Transaksi yang sudah dibatalkan tidak dapat dibatalkan lagi | state | critical | P0 | selected | TS-50 |
| SAL-016 | Status, alasan, pembatal, dan waktu pembatalan tampil di detail | happy | medium | P1 | selected | TS-50 |
| SAL-017 | Pembatalan setelah varian digabung mengembalikan stok ke varian tujuan aktif | integrasi | critical | P0 | selected | TS-51 |

### 3.10 OPN — Stock Opname

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| OPN-001 | Draft opname tersimpan dan stok tidak berubah | state | high | P1 | selected | TS-52 |
| OPN-002 | Draft dapat dibuka kembali dan diperbarui | state | medium | P1 | selected | TS-52 |
| OPN-003 | Draft dapat dihapus | destruktif | low | P2 | selected | TS-52 |
| OPN-004 | Opname selesai: stok varian berselisih menjadi hasil hitung fisik dan tercatat `opname_adjustment` | happy | critical | P0 | selected | TS-53 |
| OPN-005 | Varian tanpa selisih tidak menghasilkan pergerakan; petugas dan waktu selesai tercatat | happy | medium | P1 | selected | TS-53 |
| OPN-006 | Menyelesaikan opname dengan varian belum dihitung ditolak | negatif | high | P0 | selected | TS-54 |
| OPN-007 | Selisih tanpa catatan ditolak | negatif | high | P0 | selected | TS-54 |
| OPN-008 | Hasil hitung negatif ditolak | negatif | medium | P1 | selected | TS-54 |
| OPN-009 | Opname selesai tidak dapat diubah (`PUT`) maupun dihapus (`DELETE`) | state | high | P0 | selected | TS-55 |
| OPN-010 | Staff Pembelian/Penjualan tidak melihat draft di daftar, juga dengan `?status=draft` | security | medium | P1 | selected | TS-56 |
| OPN-011 | Staff Pembelian/Penjualan membuka URL draft dialihkan dengan pesan | security | medium | P1 | selected | TS-56 |
| OPN-012 | Dua staf menyelesaikan draft yang sama bersamaan | concurrency | medium | P2 | deferred | — |

> OPN-012 ditunda: pada SQLite penulisan sudah diserialisasi oleh kunci basis data, sehingga hasilnya tidak mewakili produksi.

### 3.11 STK — Daftar dan Riwayat Stok

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| STK-001 | Jumlah tersedia/menipis/habis sesuai definisi stok vs reorder point | happy | high | P1 | selected | TS-57 |
| STK-002 | Nilai persediaan = Σ(stok positif × harga pokok) varian aktif | integrasi | high | P1 | selected | TS-57 |
| STK-003 | Varian nonaktif/tergabung tidak tampil; pencarian dan filter bekerja | happy | medium | P1 | selected | TS-57 |
| STK-004 | Setiap jenis pergerakan (receipt, receipt_void, sale, sale_cancel, opname_adjustment, merge_adjustment) tampil dengan stok sebelum/sesudah dan petugas | integrasi | critical | P0 | selected | TS-58 |
| STK-005 | Filter Masuk, Keluar, Penyesuaian tidak tumpang tindih dan jumlahnya sama dengan total | happy | medium | P1 | selected | TS-58 |
| STK-006 | Pencarian nomor dokumen `INV-`, `IN-`, dan `OPN-` menemukan pergerakannya | happy | medium | P1 | selected | TS-58 |
| STK-007 | Referensi pembatalan tampil sebagai "Batal …" | happy | low | P2 | selected | TS-58 |

### 3.12 ROP — Reorder Point

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| ROP-001 | Status habis (stok ≤ 0), menipis (0 < stok ≤ reorder), aman (stok > reorder) tampil benar | happy | high | P1 | selected | TS-59 |
| ROP-002 | Varian habis/menipis tampil paling atas; jumlah peringatan sama dengan jumlah varian stok ≤ reorder | happy | medium | P1 | selected | TS-59 |
| ROP-003 | Staff Pembelian mengubah reorder point dan nilainya tersimpan | happy | medium | P1 | selected | TS-60 |
| ROP-004 | Reorder point negatif atau pecahan ditolak | negatif | low | P2 | selected | TS-60 |
| ROP-005 | Reorder point 1.000.000 diterima, 1.000.001 ditolak | boundary | low | P2 | selected | TS-60 |
| ROP-006 | Reorder point varian nonaktif ditolak oleh server | negatif | medium | P1 | selected | TS-60 |
| ROP-007 | Admin dapat mengatur reorder point (aktor FR-07 pada Use Case) | happy | medium | P1 | selected | TS-60 |

### 3.13 NTF — Notifikasi Stok

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| NTF-001 | Penjualan yang menghabiskan stok menghasilkan email "[Stok Habis]" | happy | medium | P1 | selected | TS-61 |
| NTF-002 | Penerima email hanya Admin/Pembelian/Gudang yang aktif; akun nonaktif dan Penjualan tidak menerima | security | medium | P1 | selected | TS-61 |
| NTF-003 | Stok turun melewati reorder point menghasilkan email "[Perlu Reorder]" kepada Admin dan Pembelian | happy | medium | P1 | selected | TS-62 |
| NTF-004 | Stok yang sudah di bawah reorder point dan turun lagi tidak menghasilkan email ulang | negatif | low | P2 | selected | TS-62 |
| NTF-005 | Penerimaan barang menghasilkan email "[Stok Masuk]" kepada Admin dan Gudang | happy | low | P2 | selected | TS-63 |

### 3.14 RNM — Koreksi Nama

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| RNM-001 | Rename produk tercatat (nama lama, baru, alasan, pengguna, waktu) dan tampil di detail produk | happy | critical | P0 | selected | TS-64 |
| RNM-002 | Rename varian tercatat di log rename | happy | critical | P0 | selected | TS-65 |
| RNM-003 | Setelah rename varian, detail penjualan dan riwayat stok lama menampilkan nama baru dan jumlah transaksi tidak berubah | integrasi | critical | P0 | selected | TS-65 |
| RNM-004 | Nama baru sama dengan nama lama ditolak tanpa membuat log | negatif | low | P2 | selected | TS-66 |
| RNM-005 | Nama baru kosong ditolak | negatif | medium | P1 | selected | TS-66 |
| RNM-006 | Nama produk/varian yang sudah dipakai ditolak | negatif | high | P1 | selected | TS-66 |
| RNM-007 | Varian yang sudah digabung tidak dapat diubah namanya | state | medium | P1 | selected | TS-66 |

### 3.15 MRG — Penggabungan Varian

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| MRG-001 | Stok sumber berpindah ke tujuan; sumber berstatus `merged` dengan stok 0; log merge dan pergerakan `merge_adjustment` tercatat | happy | critical | P0 | selected | TS-67 |
| MRG-002 | Harga pokok tujuan setelah merge = rata-rata tertimbang (termasuk saat stok tujuan 0) | integrasi | critical | P0 | selected | TS-67 |
| MRG-003 | Riwayat penjualan dan riwayat stok varian sumber tetap tampil setelah merge | integrasi | critical | P0 | selected | TS-68 |
| MRG-004 | Produk terlaris di dashboard menjumlahkan penjualan varian sumber dan tujuan | integrasi | high | P1 | selected | TS-68 |
| MRG-005 | Varian tujuan ikut dipilih sebagai sumber ditolak | negatif | medium | P1 | selected | TS-69 |
| MRG-006 | Satuan sumber berbeda dengan tujuan ditolak | negatif | high | P0 | selected | TS-69 |
| MRG-007 | Sumber yang masih ada di PO terbuka atau draft opname ditolak | negatif, integrasi | high | P0 | selected | TS-69 |
| MRG-008 | Varian tujuan nonaktif ditolak | negatif | medium | P1 | selected | TS-69 |
| MRG-009 | Produk dengan kurang dari dua varian tidak dapat membuka halaman merge | negatif | low | P2 | selected | TS-69 |
| MRG-010 | Staff Gudang dapat mengajukan merge dan Admin menyetujui/menolaknya | gap | medium | P1 | needs-clarification | TS-70 |

> MRG-010 adalah GAP-02. Test case tetap dijalankan pada Test 1; penyelesaiannya (ubah kode atau perbarui Use Case) menunggu keputusan tim. **Keputusan setelah Test 1 (CR-01, 6 Des 2026): Use Case diperbarui, merge dilakukan langsung oleh Admin.** TC-167 dibatalkan pada Test 2; isinya tidak diubah agar jejak Test 1 tetap terbaca.

### 3.16 ACC — Migrasi Data Accurate

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| ACC-001 | Template CSV terunduh dengan kolom `kode_barang;nama_barang;satuan;stok;harga_jual;kategori` | happy | low | P2 | selected | TS-71 |
| ACC-002 | Impor CSV valid membentuk batch dan item `unmapped`; stok varian tidak berubah | happy | high | P1 | selected | TS-71 |
| ACC-003 | File yang identik dengan batch sebelumnya ditolak | negatif | medium | P1 | selected | TS-72 |
| ACC-004 | Kode yang sudah diimpor di batch lain ditolak per baris | negatif | high | P1 | selected | TS-72 |
| ACC-005 | Stok negatif dan stok pecahan (`2,5`, `0.500`) ditolak per baris dengan pesan | negatif, boundary | critical | P0 | selected | TS-72 |
| ACC-006 | Angka berformat ribuan (`1.250`, `1.250,50`) dibaca sebagai 1250 dan 1250,50 | boundary | critical | P0 | selected | TS-72 |
| ACC-007 | Item dipetakan ke varian aktif lalu diverifikasi | state | high | P1 | selected | TS-73 |
| ACC-008 | Pemetaan dapat dibatalkan sebelum verifikasi | state | medium | P1 | selected | TS-73 |
| ACC-009 | Item ditolak dengan alasan; tanpa alasan ditolak | state, negatif | medium | P1 | selected | TS-73 |
| ACC-010 | Admin membuka kembali item terverifikasi/ditolak; Staff Gudang tidak dapat | state, security | medium | P1 | selected | TS-73 |
| ACC-011 | Admin membuat varian dari item Accurate dan item langsung berstatus dipetakan | happy | medium | P1 | selected | TS-74 |
| ACC-012 | Staff Gudang mendapat 403 untuk `create-variant` | security | high | P1 | selected | TS-74 |
| ACC-013 | Verifikasi item yang variannya sudah nonaktif ditolak; verifikasi massal melaporkan item yang dilewati | negatif | low | P2 | selected | TS-75 |

### 3.17 DSH — Dashboard

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| DSH-001 | Total produk aktif, total stok, menipis, habis, item tergabung, dan total PO sama dengan data modul | integrasi | high | P1 | selected | TS-76 |
| DSH-002 | Jumlah dan nilai penjualan hanya dari transaksi `completed` dalam rentang filter | integrasi | high | P1 | selected | TS-76 |
| DSH-003 | Tanggal akhir sebelum tanggal mulai dan rentang > 90 hari ditolak | negatif, boundary | low | P2 | selected | TS-77 |
| DSH-004 | Waktu muat dashboard (navigasi sampai `load`) < 3 detik, diukur 3 kali | kinerja | medium | P1 | selected | TS-78 |

### 3.18 PDF — Ekspor PDF

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| PDF-001 | PDF laporan penjualan terunduh (`application/pdf`), memuat transaksi sesuai filter, dan ringkasan tidak menghitung transaksi batal | happy | medium | P1 | selected | TS-79 |
| PDF-002 | PDF riwayat stok terunduh sesuai filter | happy | low | P2 | selected | TS-80 |
| PDF-003 | PDF bukti penerimaan terunduh untuk penerimaan aktif dan yang dibatalkan | happy | low | P2 | selected | TS-81 |
| PDF-004 | PDF opname selesai terunduh | happy | medium | P1 | selected | TS-82 |
| PDF-005 | PDF opname draft ditolak (403) | negatif | medium | P1 | selected | TS-82 |
| PDF-006 | PDF PO terunduh dan tidak mencantumkan nomor penerimaan yang dibatalkan | happy | low | P2 | selected | TS-83 |

### 3.19 PRF, LOC, TPL — Pelengkap

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| PRF-001 | Pengguna mengubah nama dan email sendiri | happy | low | P2 | selected | TS-84 |
| PRF-002 | Email yang dipakai pengguna lain ditolak | negatif | medium | P1 | selected | TS-84 |
| PRF-003 | `role` dan `is_active` yang disisipkan di `PUT /profile` tidak mengubah peran/status | security | critical | P0 | selected | TS-84 |
| LOC-001 | Memilih bahasa yang didukung menerapkan bahasa tersebut pada halaman berikutnya | happy | low | P2 | selected | TS-85 |
| LOC-002 | Kode bahasa yang tidak didukung diabaikan tanpa error | negatif | low | P2 | selected | TS-85 |
| TPL-001 | 13 route template bawaan tidak dapat diakses pengguna login | security | low | P2 | selected | TS-86 |

> TPL-001: Expected disusun berdasarkan prinsip *least privilege*, bukan dari dokumen kebutuhan, karena halaman tersebut tidak termasuk kebutuhan mana pun.

### 3.20 INT — Integrasi Lintas Modul

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| INT-001 | Siklus PO → terima sebagian → jual → batal → opname menghasilkan saldo, riwayat, reorder, dan dashboard yang konsisten | integrasi | critical | P0 | selected | TS-87 |
| INT-002 | Varian hasil migrasi Accurate dapat menerima stok dan dijual | integrasi | low | P2 | selected | TS-88 |
| INT-003 | Untuk setiap varian, `current_stock` = Σ `qty_change` pergerakannya dan tidak ada stok negatif | integrasi | critical | P0 | selected | TS-89 |

### 3.21 CON — Transaksi Bersamaan

| ID | Judul | Kategori | Risk | Prioritas | Keputusan | TS |
|---|---|---|---|---|---|---|
| CON-001 | Dua checkout paralel atas stok terakhir: tepat satu berhasil, stok akhir 0 | concurrency | critical | P0 | selected | TS-90 |
| CON-002 | Dua pembatalan paralel atas transaksi yang sama: stok bertambah sekali | concurrency | high | P1 | selected | TS-91 |
| CON-003 | Dua void paralel atas penerimaan yang sama: stok berkurang sekali | concurrency | high | P1 | selected | TS-92 |

---

## 4. Integrasi Antar Modul

| ID TS | Calon | Keterkaitan | Judul |
|---|---|---|---|
| TS-07 | AUTH-014 | tambah akun → hak akses | Akun baru langsung memperoleh hak sesuai peran |
| TS-15 | AKUN-003 | manajemen akun → autentikasi | Akun yang dinonaktifkan tidak dapat masuk |
| TS-18 | PRD-006 | produk → penjualan, stok, PO | Produk nonaktif hilang dari pilihan transaksi |
| TS-19 | PRD-008 | produk → riwayat transaksi | Produk bertransaksi tidak dapat dihapus |
| TS-29 | SUP-005 | supplier → PO | Supplier dengan PO terbuka tidak dapat dinonaktifkan |
| TS-29 | SUP-007 | supplier → PO, stok masuk | Supplier nonaktif hilang dari pilihan |
| TS-37 | PO-017 | PO → harga beli | Harga bawaan dari PO sah terakhir |
| TS-39 | RCV-002, RCV-003 | stok masuk → status PO | Penerimaan memperbarui status PO |
| TS-39 | RCV-004 | stok masuk → harga pokok → nilai persediaan | WAC setelah penerimaan PO |
| TS-42 | RCV-013 | void → stok, PO, harga pokok | Void memulihkan tiga data sekaligus |
| TS-43 | RCV-015 | void → penjualan | Void ditolak bila barang sudah terjual |
| TS-45 | SAL-001 | penjualan → stok → riwayat stok | Checkout mengurangi stok dan tercatat |
| TS-48 | SAL-011 | pembatalan → ringkasan riwayat | Transaksi batal keluar dari pendapatan |
| TS-51 | SAL-017 | pembatalan → merge → stok | Stok kembali ke varian tujuan merge |
| TS-53 | OPN-004 | opname → stok → riwayat stok | Penyesuaian stok tercatat |
| TS-61 | NTF-001, NTF-002 | penjualan → notifikasi → akun | Email ke pengguna aktif yang berhak |
| TS-65 | RNM-003 | rename → penjualan, riwayat stok | Transaksi lama tetap tersambung |
| TS-68 | MRG-003, MRG-004 | merge → penjualan, riwayat stok, dashboard | Histori tetap utuh setelah merge |
| TS-69 | MRG-007 | merge → PO, opname | Merge dicegah oleh dokumen terbuka |
| TS-74 | ACC-011 | migrasi → produk/varian | Varian dibuat dari data Accurate |
| TS-76 | DSH-001, DSH-002 | dashboard → stok, penjualan, merge, PO | Angka dashboard sama dengan modul sumber |
| TS-87 | INT-001 | PO → stok masuk → penjualan → opname → dashboard | Siklus lengkap stok |
| TS-88 | INT-002 | migrasi → stok masuk → penjualan | Varian migrasi dapat dipakai |
| TS-89 | INT-003 | seluruh modul → pergerakan stok | Invarian saldo stok |

## 5. Ringkasan Inventaris

| Kode | Fitur | Calon | Selected | Deferred | Needs-clarification | Test Scenario |
|---|---|---:|---:|---:|---:|---:|
| AUTH | Autentikasi | 19 | 19 | 0 | 0 | 9 |
| RBAC | Hak akses | 13 | 13 | 0 | 0 | 4 |
| AKUN | Manajemen akun (gap) | 5 | 4 | 0 | 1 | 2 |
| PRD | Produk | 11 | 11 | 0 | 0 | 6 |
| VAR | Varian | 13 | 12 | 1 | 0 | 5 |
| SUP | Supplier | 9 | 9 | 0 | 0 | 4 |
| PO | Purchase Order | 18 | 17 | 1 | 0 | 7 |
| RCV | Stok masuk | 17 | 17 | 0 | 0 | 7 |
| SAL | Penjualan | 17 | 17 | 0 | 0 | 7 |
| OPN | Opname | 12 | 11 | 1 | 0 | 5 |
| STK | Stok & riwayat | 7 | 7 | 0 | 0 | 2 |
| ROP | Reorder point | 7 | 7 | 0 | 0 | 2 |
| NTF | Notifikasi | 5 | 5 | 0 | 0 | 3 |
| RNM | Rename | 7 | 7 | 0 | 0 | 3 |
| MRG | Merge | 10 | 9 | 0 | 1 | 4 |
| ACC | Migrasi Accurate | 13 | 13 | 0 | 0 | 5 |
| DSH | Dashboard | 4 | 4 | 0 | 0 | 3 |
| PDF | Ekspor PDF | 6 | 6 | 0 | 0 | 5 |
| PRF/LOC/TPL | Pelengkap | 6 | 6 | 0 | 0 | 3 |
| INT | Integrasi | 3 | 3 | 0 | 0 | 3 |
| CON | Concurrency | 3 | 3 | 0 | 0 | 3 |
| **Total** | | **205** | **200** | **3** | **2** | **92** |

Calon berstatus *needs-clarification* (AKUN-005, MRG-010) tetap dirancang menjadi test case. Calon *deferred* (VAR-013, PO-018, OPN-012) tidak dibuatkan test case dan dicatat sebagai keterbatasan.

**Perkiraan jumlah test case pada dokumen 05:** 202 (200 selected + 2 needs-clarification), satu test case per calon scenario.

## 6. Pemetaan Kebutuhan

| Kebutuhan | Test Scenario |
|---|---|
| FR-01 Login | TS-01 s.d. TS-06, TS-10 s.d. TS-13 |
| FR-02 Kelola akun | TS-04, TS-07 s.d. TS-09, TS-14, TS-15 |
| FR-03 Produk & varian | TS-16 s.d. TS-26, TS-74 |
| FR-04 Koreksi nama | TS-24, TS-64 s.d. TS-66 |
| FR-05 ProductRenameLog | TS-21, TS-64, TS-65 |
| FR-06 Merge + ProductMergeLog | TS-26, TS-51, TS-67 s.d. TS-70 |
| FR-07 Reorder point | TS-59, TS-60 |
| FR-08 Stok masuk | TS-38 s.d. TS-43, TS-81, TS-87, TS-88 |
| FR-09 Stock opname | TS-52 s.d. TS-56, TS-82, TS-87 |
| FR-10 Notifikasi stok | TS-59, TS-61 s.d. TS-63 |
| FR-11 Riwayat stok | TS-58, TS-80, TS-87, TS-89 |
| FR-12 Penjualan | TS-45 s.d. TS-51, TS-87, TS-88 |
| FR-13 Cari produk & stok | TS-20, TS-57 |
| FR-14 PO & kedatangan barang | TS-27 s.d. TS-44, TS-83, TS-87 |
| FR-15 Dashboard | TS-68, TS-76 s.d. TS-78 |
| FR-16 Laporan penjualan | TS-48, TS-49, TS-79 |
| NFR-02 Histori tidak hilang | TS-19, TS-25, TS-42, TS-51, TS-65, TS-67, TS-68, TS-89 |
| NFR-03 Transaksi bersamaan | TS-90 s.d. TS-92 |
| NFR-04 Dashboard < 3 detik | TS-78 |

Seluruh FR-01 s.d. FR-16 serta NFR-02, NFR-03, dan NFR-04 memiliki minimal satu test scenario.
