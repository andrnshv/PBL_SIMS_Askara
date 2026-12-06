# 05 — Test Case

**LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA**

| Atribut | Keterangan |
|---|---|
| ID Dokumen | PRJ-01 / Dokumen 05 |
| Versi | 1.1 (disetujui; dikoreksi sebelum Test 1 — lihat Riwayat Perubahan) |
| Tanggal | 6 Desember 2026 |
| Versi kode | `main@fce5a1d` (branch kerja `qa/e2e-testing`) |
| Acuan | `04_Test_Scenario.md` (TS-01 s.d. TS-92, 202 calon scenario yang diturunkan) |
| Jumlah test case | 202 (TC-001 s.d. TC-202) |

> Dokumen ini adalah **rancangan**. Status Pass/Fail dicatat pada `06_Laporan_Test_1.md` dan `08_Laporan_Test_2.md`. Langkah dan Hasil yang Diharapkan **tidak diubah** antara Test 1 dan Test 2 (Dokumen 02, PR-03).
>
> ID memakai tiga digit (TC-001) karena jumlah test case melebihi 99.

---

## 1. Konvensi

### 1.1 Format Langkah (Peta Langkah kriteria dosen)

Setiap langkah ditulis sebagai **aksi pengguna → endpoint**. Lapis pengujian:

| Lapis | Arti |
|---|---|
| **[UI]** | Dijalankan Playwright melalui peramban Chromium: membuka halaman, mengisi formulir, menekan tombol, membaca tampilan |
| **[API]** | Dijalankan Playwright `request` dengan sesi login dan token CSRF yang sah, untuk mengirim permintaan yang tidak dapat dibuat dari antarmuka |
| **[DB]** | Kueri **baca-saja** ke SQLite uji untuk memeriksa efek samping (stok, log, status) |
| **[LOG]** | Pemeriksaan `storage/logs/laravel.log` (email notifikasi ditulis ke log karena `MAIL_MAILER=log`) |

Pesan dalam tanda petik pada kolom *Hasil yang Diharapkan* adalah pesan persis dari kode sumber pada commit `fce5a1d`.

### 1.2 Akun Uji

Kata sandi seluruh akun: `password123`. Akun dibuat oleh `database/seeders/E2eSeeder.php` (hanya `APP_ENV=e2e` + SQLite).

| Kode | Email | Peran | Status | Dipakai oleh |
|---|---|---|---|---|
| U-ADM | admin@test.com | admin | aktif | Umum |
| U-GDG | gudang@test.com | staff_gudang | aktif | Umum |
| U-JUAL | penjualan@test.com | staff_penjualan | aktif | Umum |
| U-BELI | pembelian@test.com | staff_pembelian | aktif | Umum |
| U-NON | nonaktif@test.com | staff_gudang | nonaktif | TC-008, TC-147 |
| U-RL | ratelimit@test.com | staff_gudang | aktif | TC-007 (khusus rate limit) |
| U-KRB | korban@test.com | staff_gudang | aktif | TC-009 (dinonaktifkan di tengah sesi) |
| U-PRF | profil@test.com | staff_penjualan | aktif | TC-191 s.d. TC-193 |
| U-AKN | akun-ubah@test.com | staff_penjualan | aktif | TC-034 s.d. TC-036 |

Akun U-RL, U-KRB, U-PRF, dan U-AKN **belum ada** di `E2eSeeder`; ditambahkan pada persiapan Test 1 (ST-01.9).

### 1.3 Prinsip Data Uji

| ID | Prinsip |
|---|---|
| DU-01 | Basis data uji di-reset (`migrate:fresh` + `E2eSeeder`, `--env=e2e`) sebelum setiap run penuh |
| DU-02 | Test case yang mengubah stok, harga, atau status membuat produk, varian, supplier, dan dokumennya sendiri dengan prefiks `TCnnn` (mis. produk `TC104 Gerinda`, SKU `TC104-A`), sehingga tidak saling memengaruhi |
| DU-03 | Data prasyarat dibuat **melalui endpoint aplikasi** (lihat §1.4), bukan disisipkan langsung ke basis data, agar prasyarat itu sendiri ikut teruji |
| DU-04 | Pengecualian DU-03 hanya untuk kondisi yang **tidak memiliki antarmuka** di aplikasi (mis. menonaktifkan akun sebelum FR-02 tersedia); dicatat sebagai [DB-SET] pada langkah |
| DU-05 | Tanggal transaksi memakai tanggal saat eksekusi (`HARI_INI`) |
| DU-06 | Berkas CSV Accurate disimpan sebagai fixture di `tests/e2e/fixtures/` dengan kode berprefiks nomor TC |

### 1.4 Prasyarat Teknis (Helper Playwright)

| ID | Helper | Endpoint | Expected Prasyarat |
|---|---|---|---|
| H-01 | Login per peran, sesi disimpan (`storageState`) | `POST /signin` | 302 ke `/` |
| H-02 | Buat produk (Admin) | `POST /products` | 302 ke `/products` |
| H-03 | Buat varian (Admin), tanpa foto | `POST /products/{id}/variants` | 302 ke `/products/{id}` |
| H-04 | Stok masuk tanpa PO (Gudang) | `POST /stock/incoming` | 302 ke `/stock/receipts/{id}` |
| H-05 | Buat supplier (Pembelian) | `POST /suppliers` | 302 ke `/suppliers` |
| H-06 | Buat PO dan kirim (Pembelian) | `POST /purchase-orders` (`action=send`) | 302 ke `/purchase-orders/{id}` |
| H-07 | Terima barang dari PO (Gudang) | `POST /stock/incoming` dengan `purchase_order_id` | 302 ke `/stock/receipts/{id}` |
| H-08 | Penjualan (Penjualan) | `POST /sales` | 302 ke `/sales` |
| H-09 | Kueri baca-saja SQLite | — | — |
| H-10 | [DB-SET] Ubah kolom yang tidak memiliki antarmuka | — | Hanya untuk kondisi DU-04 |
| H-11 | Baca entri email di `laravel.log` sejak penanda waktu | — | — |
| H-12 | Ekstraksi teks PDF | — | Berkas diawali `%PDF` |

### 1.5 Prasyarat Khusus

| ID | Prasyarat | Berlaku untuk |
|---|---|---|
| PK-01 | `STOCK_ALERT_TO` kosong di `.env.e2e` agar penerima email diambil dari tabel `users` (`StockAlertService.php:120-133`) | TC-146 s.d. TC-150 |
| PK-02 | Server dapat memproses permintaan paralel. `php artisan serve` di Windows hanya satu proses (`PHP_CLI_SERVER_WORKERS` tidak didukung di Windows), sehingga TC-200 s.d. TC-202 menjalankan **dua instance tambahan** `php artisan serve --env=e2e` (port 8011 dan 8012) ke basis data SQLite dan folder sesi yang sama. Satu sesi login (cookie tidak dipisahkan per port) mengirim permintaan ke kedua instance secara bersamaan. Konfigurasi Laragon tidak diubah. Jika instance tidak dapat dijalankan, ketiga TC berstatus **Not Run** | TC-200 s.d. TC-202 |
| PK-03 | `SqlHelper::likePattern()` sengaja tidak meng-escape `%` dan `_` pada SQLite (`SqlHelper.php:21-24`); hasil TC-047 pada SQLite dicatat beserta catatan perbedaan dengan PostgreSQL | TC-047 |
| PK-04 | Uji kinerja dijalankan setelah data Test 1 terbentuk, tanpa proses lain yang berat di mesin uji | TC-184 |

---

## 2. Daftar Test Case

### 2.1 SC-01 Autentikasi (TS-01 s.d. TS-09)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-001 | TS-01 | AUTH-001 | [UI] 1) Buka `/signin` 2) Isi email & kata sandi 3) Klik tombol masuk → `POST /signin` | U-ADM | Diarahkan ke `/` (200), dashboard tampil dengan nama "Admin E2E", pesan "Berhasil login."; [DB] `users.last_login_at` terisi | P0 |
| TC-002 | TS-01 | AUTH-002 | [UI] Ulangi langkah TC-001 untuk tiga akun | U-GDG, U-JUAL, U-BELI | Ketiga akun diarahkan ke `/` dan nama masing-masing tampil di header | P0 |
| TC-003 | TS-02 | AUTH-003 | [UI] 1) Buka `/signin` 2) Isi email benar dengan kata sandi salah 3) Kirim | admin@test.com / `salah12345` | Tetap di `/signin`; pesan "Email atau password salah, atau akun tidak aktif."; isian email tetap terisi; `GET /` diarahkan ke `/signin` | P0 |
| TC-004 | TS-02 | AUTH-004 | [UI] Seperti TC-003 dengan email tidak terdaftar | tidakada@test.com / password123 | Pesan yang sama dengan TC-003 (tidak membedakan email salah/kata sandi salah); tidak ada sesi | P0 |
| TC-005 | TS-02 | AUTH-005 | [API] `POST /signin` dengan `email` dan `password` kosong | email="", password="" | 302 kembali ke `/signin`; galat validasi pada `email` dan `password`; tidak ada sesi | P1 |
| TC-006 | TS-02 | AUTH-006 | [API] `POST /signin` dengan format email tidak valid | email=`bukan-email` | 302 kembali; galat validasi pada `email`; tidak ada sesi | P2 |
| TC-007 | TS-03 | AUTH-007 | [UI] 1) Login dengan kata sandi salah 5 kali berturut-turut 2) Login ke-6 dengan kata sandi **benar** | U-RL | Percobaan ke-6 ditolak dengan pesan "Terlalu banyak percobaan login. Coba lagi dalam N detik."; `GET /` diarahkan ke `/signin` | P0 |
| TC-008 | TS-04 | AUTH-008 | [UI] Login dengan akun nonaktif | U-NON | Ditolak dengan pesan "Email atau password salah, atau akun tidak aktif."; tidak ada sesi | P0 |
| TC-009 | TS-04 | AUTH-009 | 1) [UI] Login U-KRB, buka `/stock` (200) 2) [DB-SET] `users.is_active=false` untuk U-KRB 3) [UI] Muat ulang `/stock` 4) [DB-SET] kembalikan `is_active=true` | U-KRB | Langkah 3 diarahkan ke `/signin` dengan pesan "Akun kamu tidak aktif. Hubungi admin."; `GET /` berikutnya tetap diarahkan ke `/signin` (sesi berakhir) | P0 |
| TC-010 | TS-05 | AUTH-010 | [UI] 1) Login 2) Klik Logout → `POST /logout` 3) Buka `/` | U-JUAL | Langkah 2 diarahkan ke `/signin`; langkah 3 diarahkan ke `/signin` | P0 |
| TC-011 | TS-05 | AUTH-011 | [API] 1) Login 2) `GET /logout` 3) `GET /` | U-JUAL | Langkah 2 = 405 Method Not Allowed; langkah 3 = 200 (sesi tidak berakhir oleh GET) | P1 |
| TC-012 | TS-06 | AUTH-012 | [UI] Tanpa login buka `/stock` | Tamu | Diarahkan ke `/login` lalu `/signin` | P0 |
| TC-013 | TS-06 | AUTH-013 | [UI] Login lalu buka `/signin` | U-ADM | Diarahkan ke `/` (dashboard) | P2 |
| TC-014 | TS-07 | AUTH-014 | [UI] 1) Admin buka `/signup` 2) Isi nama, email, peran Staff Gudang, kata sandi & konfirmasi → `POST /signup` 3) Logout 4) Login dengan akun baru 5) Buka `/sales` | Nama `TC014 Gudang Baru`, email `tc014@test.com`, kata sandi `rahasia123` | Langkah 2: pesan 'Akun "TC014 Gudang Baru" berhasil dibuat.'; langkah 4: dashboard tampil, sidebar memuat "Opname Stok" dan "Migrasi Accurate" tetapi tidak "Transaksi Penjualan"; langkah 5: 403 | P0 |
| TC-015 | TS-08 | AUTH-015 | [UI] Admin menambah akun dengan email yang sudah terdaftar | email `admin@test.com` | Pesan "Email ini sudah terdaftar."; jumlah akun tidak bertambah | P1 |
| TC-016 | TS-08 | AUTH-016 | [UI] 1) Tambah akun dengan kata sandi 7 karakter 2) Ulangi dengan 8 karakter | `1234567` lalu `12345678`, email `tc016@test.com` | Langkah 1: "Password minimal 8 karakter."; langkah 2: akun berhasil dibuat | P1 |
| TC-017 | TS-08 | AUTH-017 | [UI] Tambah akun dengan konfirmasi kata sandi berbeda | `rahasia123` / `rahasia124` | Pesan "Konfirmasi password tidak cocok."; akun tidak dibuat | P1 |
| TC-018 | TS-08 | AUTH-018 | [API] Admin `POST /signup` dengan peran di luar daftar | `role=superadmin`, email `tc018@test.com` | Pesan "Role tidak valid."; [DB] tidak ada akun `tc018@test.com` | P1 |
| TC-019 | TS-09 | AUTH-019 | [API] Untuk tiap peran: `GET /signup` dan `POST /signup` dengan data valid | U-GDG, U-JUAL, U-BELI; email `tc019-<peran>@test.com` | Seluruh permintaan 403; [DB] tidak ada akun baru | P0 |

### 2.2 SC-02 Hak Akses (TS-10 s.d. TS-13)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-020 | TS-10 | RBAC-001 | [API] Login Staff Penjualan, kirim `GET` ke daftar halaman | U-JUAL; Diizinkan: `/`, `/profile`, `/products`, `/stock`, `/stock/history`, `/reorder`, `/sales`, `/sales/history`, `/stock/opname`. Ditolak: `/products/create`, `/signup`, `/stock/incoming`, `/goods-receipts`, `/purchase-orders`, `/purchase-orders/create`, `/suppliers`, `/accurate-migration`, `/stock/opname/create` | Seluruh halaman diizinkan = 200; seluruh halaman ditolak = 403 | P0 |
| TC-021 | TS-10 | RBAC-002 | [API] Seperti TC-020 untuk Staff Gudang | U-GDG; Diizinkan: halaman umum + `/stock/incoming`, `/goods-receipts`, `/stock/opname`, `/stock/opname/create`, `/accurate-migration`. Ditolak: `/sales`, `/sales/history`, `/purchase-orders`, `/suppliers`, `/products/create`, `/signup` | Diizinkan = 200; ditolak = 403 | P0 |
| TC-022 | TS-10 | RBAC-003 | [API] Seperti TC-020 untuk Staff Pembelian | U-BELI; Diizinkan: halaman umum + `/purchase-orders`, `/purchase-orders/create`, `/suppliers`, `/stock/incoming`, `/goods-receipts`, `/stock/opname`. Ditolak: `/sales`, `/stock/opname/create`, `/accurate-migration`, `/products/create`, `/signup` | Diizinkan = 200; ditolak = 403 | P0 |
| TC-023 | TS-10 | RBAC-004 | [API] Login Admin, `GET` seluruh halaman bisnis pada TC-020 s.d. TC-022 | U-ADM | Seluruhnya 200 | P0 |
| TC-024 | TS-10 | RBAC-005 | [API] Tanpa login, `GET` seluruh halaman pada TC-023 | Tamu | Seluruhnya 302 ke `/login` | P0 |
| TC-025 | TS-11 | RBAC-006 | [UI] Untuk tiap peran: login, kumpulkan seluruh tautan menu sidebar (termasuk submenu), buka setiap tautan | U-ADM, U-GDG, U-JUAL, U-BELI | Menu sesuai `MenuHelper.php` (Penjualan: Transaksi & Riwayat Penjualan; Gudang: Stok Masuk, Penerimaan Barang, Migrasi Accurate; Pembelian: Stok Masuk, Penerimaan Barang, Pembelian, Supplier; Admin: semua + Tambah Akun); **tidak ada satu pun tautan menu yang menghasilkan 403** | P0 |
| TC-026 | TS-12 | RBAC-007 | 1) H-04 stok masuk oleh Gudang 2) [UI] Staff Penjualan buka `/stock/history` dan cari nomor `IN-` tersebut | Varian `TC026-A` | Nomor `IN-` tampil sebagai teks, bukan tautan; tidak ada tautan di halaman yang menghasilkan 403 | P1 |
| TC-027 | TS-12 | RBAC-008 | [UI] Staff Penjualan buka `/stock` | U-JUAL | Tombol "Catat Stok Masuk" tidak tampil | P1 |
| TC-028 | TS-12 | RBAC-009 | 1) H-06 + H-07 penerimaan berbasis PO 2) [UI] Staff Gudang buka `/goods-receipts` dan detail penerimaan tersebut, kumpulkan seluruh tautan & breadcrumb | Varian `TC028-A` | Tidak ada tautan/breadcrumb ke `/purchase-orders` (403 bagi Gudang); seluruh tautan di halaman menghasilkan 200 | P1 |
| TC-029 | TS-13 | RBAC-010 | [API] Staff Penjualan `PUT /reorder` | `items[<id TC029-A>][reorder_point]=99` (awal 5) | 403; [DB] `reorder_point` tetap 5 | P0 |
| TC-030 | TS-13 | RBAC-011 | [API] Staff Gudang `DELETE /products/{id}` | Produk `TC030 Produk` | 403; [DB] produk masih ada | P0 |
| TC-031 | TS-13 | RBAC-012 | [API] Staff Pembelian `PATCH /products/{id}/rename` | Produk `TC031 Produk`, `name=TC031 Diubah` | 403; [DB] nama tetap; tidak ada baris baru di `product_rename_logs` | P0 |
| TC-032 | TS-13 | RBAC-013 | 1) H-04 stok masuk 5 unit 2) [API] Staff Penjualan `POST /stock/receipts/{id}/void` | `void_reason=uji akses` | 403; [DB] `stock_receipts.status=posted`; stok varian tetap 5 | P0 |

### 2.3 SC-03 Manajemen Akun — Gap Kebutuhan (TS-14, TS-15)

Fitur belum tersedia pada `fce5a1d`. Test case dirancang dari Use Case FR-02 dan diharapkan **Fail** pada Test 1 (Dokumen 01 §4.1).

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-033 | TS-14 | AKUN-001 | [UI] Admin membuka menu Akun lalu halaman daftar akun | U-ADM | Halaman daftar akun tersedia dan memuat seluruh akun uji beserta peran dan status aktif | P0 |
| TC-034 | TS-14 | AKUN-002 | [UI] 1) Admin mengubah U-AKN: nama, email, peran menjadi Staff Gudang 2) Login sebagai akun tersebut 3) Buka `/sales` dan `/stock/opname/create` | U-AKN → `TC034 Akun Diubah`, `tc034@test.com` | Perubahan tersimpan; login memakai email baru berhasil; `/sales` = 403 dan `/stock/opname/create` = 200 | P0 |
| TC-035 | TS-15 | AKUN-003 | [UI] 1) Admin menonaktifkan akun TC-034 2) Login sebagai akun tersebut | Akun TC-034 | Status tampil nonaktif; login ditolak dengan pesan "Email atau password salah, atau akun tidak aktif." | P0 |
| TC-036 | TS-15 | AKUN-004 | [UI] 1) Admin mengaktifkan kembali akun TC-035 2) Login | Akun TC-034 | Login berhasil ke dashboard | P0 |
| TC-037 | TS-15 | AKUN-005 | [UI] Admin mencoba menonaktifkan akunnya sendiri | U-ADM | Ditolak dengan pesan; U-ADM tetap aktif dan tetap dapat login *(needs-clarification; **dibatalkan oleh CR-02 setelah Test 1**)* | P1 |

### 2.4 SC-04 Master Produk (TS-16 s.d. TS-21)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-038 | TS-16 | PRD-001 | [UI] 1) Admin buka `/products/create` 2) Isi formulir → `POST /products` 3) Cari nama di `/products` | Nama `TC038 Gerinda Tangan`, kategori `Perkakas`, deskripsi `Uji`, status Aktif | Diarahkan ke `/products` dengan pesan 'Produk "TC038 Gerinda Tangan" berhasil ditambahkan.'; produk tampil di hasil pencarian | P0 |
| TC-039 | TS-17 | PRD-002 | [API] `POST /products` dengan nama berisi spasi saja | `name="   "` | Pesan "Nama produk wajib diisi."; produk tidak dibuat | P1 |
| TC-040 | TS-17 | PRD-003 | [UI] Tambah produk dengan nama yang sama dengan TC-038 | `TC038 Gerinda Tangan` | Pesan "Nama produk sudah terdaftar."; jumlah produk tetap | P1 |
| TC-041 | TS-17 | PRD-004 | [API] 1) `POST /products` nama 255 karakter 2) nama 256 karakter | `TC041` + huruf `A` hingga 255/256 | Langkah 1 berhasil; langkah 2 pesan "Nama produk maksimal 255 karakter." | P2 |
| TC-042 | TS-18 | PRD-005 | 1) [UI] Admin ubah kategori, deskripsi, status produk → `PUT /products/{id}` 2) [API] `PUT /products/{id}` menyisipkan `name=TC042 Susupan` | Produk `TC042 Produk` | Pesan 'Produk "TC042 Produk" berhasil diperbarui.'; kategori/deskripsi/status berubah; [DB] nama tetap `TC042 Produk` | P1 |
| TC-043 | TS-18 | PRD-006 | 1) H-02, H-03, H-04 (stok 10) 2) [UI] Admin ubah status produk menjadi Tidak Aktif 3) Periksa `/sales` (Penjualan), `/stock` , `/stock/incoming` (Gudang), `/purchase-orders/create` (Pembelian) | Produk `TC043 Produk`, varian `TC043-A` | Varian `TC043-A` tidak muncul di keempat halaman | P1 |
| TC-044 | TS-19 | PRD-007 | [UI] 1) H-02 + H-03 (tanpa transaksi) 2) Admin hapus produk → `DELETE /products/{id}` | Produk `TC044 Produk`, varian `TC044-A` | Pesan 'Produk "TC044 Produk" berhasil dihapus.'; [DB] produk dan variannya terhapus | P1 |
| TC-045 | TS-19 | PRD-008 | [UI] 1) H-02, H-03, H-04 (stok 3) 2) Admin hapus produk | Produk `TC045 Produk` | Pesan 'Produk "TC045 Produk" tidak dapat dihapus karena variannya sudah memiliki stok atau riwayat transaksi. Ubah statusnya menjadi Tidak Aktif lewat menu Edit.'; [DB] produk, varian, dan pergerakannya tetap ada | P0 |
| TC-046 | TS-20 | PRD-009 | [UI] Di `/products` cari berdasarkan nama produk, nama varian, SKU; lalu filter kategori | Produk `TC046 Mesin Bor` kategori `TC046Kat`, varian `Ukuran Kecil` SKU `TC046-SKU` | Keempat cara menampilkan `TC046 Mesin Bor` | P1 |
| TC-047 | TS-20 | PRD-010 | [UI] Cari dengan kata kunci `%` lalu `_` | Data produk seluruh run | Hasil hanya produk yang namanya/varian/SKU mengandung karakter tersebut (bukan seluruh produk). *Catatan PK-03* | P2 |
| TC-048 | TS-21 | PRD-011 | [UI] Buka `/products/{id}` produk yang sudah di-rename pada TC-151 | Produk TC-151 | Daftar varian tampil; riwayat perubahan nama memuat nama lama, nama baru, alasan, pengguna, waktu | P2 |

### 2.5 SC-05 Varian Produk (TS-22 s.d. TS-26)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-049 | TS-22 | VAR-001 | [UI] 1) H-02 2) Admin buka `/products/{id}/variants/create`, isi tanpa foto → `POST /products/{id}/variants` | Produk `TC049 Produk`; SKU `TC049-A`, nama `Ukuran 4 inch`, satuan `pcs`, harga 15000, reorder 5, Aktif | Pesan 'Varian "Ukuran 4 inch" berhasil ditambahkan.'; detail produk menampilkan varian dengan stok 0 | P0 |
| TC-050 | TS-23 | VAR-002 | [UI] Tambah varian dengan SKU milik varian lain | SKU `TC049-A` | Pesan "SKU sudah digunakan oleh varian lain." | P1 |
| TC-051 | TS-23 | VAR-003 | [UI] 1) Tambah varian bernama sama di produk yang sama 2) Tambah varian bernama sama di produk lain | Nama `Ukuran 4 inch`; produk `TC049 Produk` lalu `TC051 Produk` | Langkah 1: "Nama varian sudah dipakai di produk ini."; langkah 2: berhasil | P1 |
| TC-052 | TS-23 | VAR-004 | [API] Tambah varian dengan harga negatif | `selling_price=-1` | Pesan "Harga jual tidak boleh negatif." | P1 |
| TC-053 | TS-23 | VAR-005 | [API] Tambah varian dengan reorder point negatif, lalu pecahan | `reorder_point=-1`; `reorder_point=2.5` | "Reorder point tidak boleh negatif." dan "Reorder point harus berupa bilangan bulat." | P2 |
| TC-054 | TS-23 | VAR-006 | [API] Tambah varian dengan satuan kosong | `unit=""` | Pesan "Satuan wajib diisi." | P2 |
| TC-055 | TS-24 | VAR-007 | [UI] Admin buka formulir ubah varian TC-049, ubah harga dan reorder point, simpan → `PUT /products/{id}/variants/{vid}` | Harga 16000, reorder 7 | Pesan "Varian produk berhasil diperbarui."; nilai baru tampil di detail produk | P0 |
| TC-056 | TS-24 | VAR-008 | [API] `PUT` varian dengan field sah ditambah `name` dan `current_stock` | `name=NAMA SUSUPAN`, `current_stock=999` pada varian `TC056-A` (stok 4) | Permintaan berhasil; [DB] nama tetap, stok tetap 4; tidak ada baris baru di `product_rename_logs` | P0 |
| TC-057 | TS-25 | VAR-009 | [UI] Hapus varian tanpa riwayat → `DELETE /products/{id}/variants/{vid}` | Varian `TC057-A` | Pesan 'Varian "…" berhasil dihapus.'; [DB] varian terhapus | P1 |
| TC-058 | TS-25 | VAR-010 | [UI] 1) H-04 (stok 2) 2) Hapus varian | Varian `TC058-A` | Pesan berisi "tidak dapat dihapus karena sudah memiliki stok atau riwayat transaksi"; varian tetap ada | P0 |
| TC-059 | TS-25 | VAR-011 | [API] `DELETE` varian sumber hasil merge TC-158 | Varian sumber TC-158 | Pesan berisi "sudah digabungkan ke varian lain sehingga tidak dapat dihapus"; varian tetap ada | P1 |
| TC-060 | TS-26 | VAR-012 | [API] `GET .../variants/{vid}/edit` dan `PUT` untuk varian sumber TC-158 | Varian sumber TC-158 | Keduanya 404 | P1 |

### 2.6 SC-06 Supplier (TS-27 s.d. TS-30)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-061 | TS-27 | SUP-001 | [UI] Pembelian buka `/suppliers/create`, isi → `POST /suppliers` | `TC061 CV Sumber Teknik`, kontak `Budi`, telp `0811111`, email `tc061@supplier.test` | Pesan "Supplier berhasil ditambahkan."; supplier tampil berstatus aktif | P1 |
| TC-062 | TS-27 | SUP-002 | [UI] Ubah telepon dan alamat supplier TC-061 → `PUT /suppliers/{id}` | Telp `0822222`, alamat `Malang` | Pesan "Data supplier berhasil diperbarui."; nilai baru tampil | P1 |
| TC-063 | TS-28 | SUP-003 | [UI] Tambah supplier bernama sama dengan beda huruf besar/kecil dan spasi | `  tc061 cv sumber TEKNIK ` | Pesan "Nama supplier sudah digunakan." | P1 |
| TC-064 | TS-28 | SUP-004 | [API] Tambah supplier dengan email tidak valid | `email=bukan-email` | Pesan "Format email tidak valid." | P2 |
| TC-065 | TS-29 | SUP-005 | 1) H-05, lalu PO draft untuk supplier tsb 2) [UI] Klik nonaktifkan → `DELETE /suppliers/{id}` | Supplier `TC065 Supplier` | Pesan "Supplier masih memiliki Purchase Order yang belum selesai (draft/dikirim/parsial). Selesaikan atau batalkan PO terlebih dahulu."; status tetap aktif | P1 |
| TC-066 | TS-29 | SUP-006 | [UI] Nonaktifkan supplier tanpa PO terbuka | Supplier `TC066 Supplier` | Pesan "Supplier berhasil dinonaktifkan."; status nonaktif | P1 |
| TC-067 | TS-29 | SUP-007 | [UI] Buka `/purchase-orders/create` (Pembelian) dan `/stock/incoming` (Gudang), periksa pilihan supplier | Supplier TC-066 | `TC066 Supplier` tidak ada di kedua pilihan | P1 |
| TC-068 | TS-29 | SUP-008 | [UI] Aktifkan kembali supplier TC-066 → `POST /suppliers/{id}/activate`, lalu buka `/purchase-orders/create` | Supplier TC-066 | Pesan "Supplier berhasil diaktifkan kembali."; supplier muncul lagi di pilihan PO | P2 |
| TC-069 | TS-30 | SUP-009 | [UI] Cari `TC06` lalu filter status Aktif dan Nonaktif | Supplier TC-061 s.d. TC-066 | Hasil pencarian hanya supplier yang cocok; filter menampilkan status yang sesuai; kartu total/aktif/nonaktif sama dengan [DB] | P2 |

### 2.7 SC-07 Purchase Order (TS-31 s.d. TS-37)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-070 | TS-31 | PO-001 | [UI] Pembelian buka `/purchase-orders/create`, isi, simpan sebagai draft → `POST /purchase-orders` (`action=draft`) | Supplier `TC070 Supplier`, tanggal `HARI_INI`, estimasi `HARI_INI+3`, varian `TC070-A` qty 10 @1000 | Pesan "Draft PO disimpan."; status Draft; nomor cocok pola `PO-YYYYMMDD-NNN` | P0 |
| TC-071 | TS-31 | PO-002 | [UI] Seperti TC-070 dengan tombol kirim (`action=send`) | Varian `TC071-A` qty 5 @2000 | Pesan "PO disimpan dan ditandai Dikirim."; status Dikirim (`ordered`) | P0 |
| TC-072 | TS-32 | PO-003 | [API] `POST /purchase-orders` tanpa item | `items=[]` | Pesan "Tambahkan minimal satu varian." | P1 |
| TC-073 | TS-32 | PO-004 | [API] Dua baris dengan varian yang sama | `TC073-A` dua kali | Pesan "Varian yang sama tidak boleh dipilih dua kali." | P1 |
| TC-074 | TS-32 | PO-005 | [API] 1) qty 0 2) qty 1 | Varian `TC074-A` | Langkah 1: "Jumlah pesanan minimal satu."; langkah 2: PO tersimpan | P1 |
| TC-075 | TS-32 | PO-006 | [API] Harga beli negatif | `unit_cost=-1` | Pesan "Harga beli tidak boleh negatif." | P1 |
| TC-076 | TS-32 | PO-007 | [API] Estimasi tiba sebelum tanggal PO | `order_date=HARI_INI`, `expected_date=HARI_INI-1` | Pesan "Estimasi tiba tidak boleh sebelum tanggal PO." | P2 |
| TC-077 | TS-32 | PO-008 | [API] 1) `supplier_id` milik supplier nonaktif 2) varian nonaktif | Supplier nonaktif `TC077 Supplier`; varian nonaktif `TC077-B` | Langkah 1: galat pada `supplier_id`, PO tidak dibuat; langkah 2: "Ada varian yang tidak aktif, produk nonaktif, atau sudah digabung." | P1 |
| TC-078 | TS-33 | PO-009 | [UI] Buka draft TC-070, klik kirim → `POST /purchase-orders/{id}/send` | PO TC-070 | Pesan "PO ditandai sebagai Dikirim."; status Dikirim | P0 |
| TC-079 | TS-33 | PO-010 | 1) PO draft dengan varian `TC079-A` 2) [UI] Admin ubah varian `TC079-A` menjadi Tidak Aktif 3) [UI] Pembelian klik kirim | Varian `TC079-A` | Pesan "Ada varian atau produk pada PO ini yang sudah tidak aktif atau sudah digabung. Perbaiki draft PO sebelum mengirim."; status tetap Draft. *Kondisi supplier nonaktif tidak dapat dibentuk karena SUP-005 mencegah penonaktifan supplier yang masih memiliki draft* | P0 |
| TC-080 | TS-34 | PO-011 | 1) [UI] Buka `/purchase-orders/{id}/edit` untuk PO `ordered` 2) [API] `PUT /purchase-orders/{id}` | PO TC-071 | Langkah 1 dialihkan ke detail dengan pesan "Hanya PO berstatus Draft yang dapat diubah."; langkah 2 pesan sama; [DB] item PO tidak berubah | P0 |
| TC-081 | TS-34 | PO-012 | [UI] 1) Hapus PO draft → `DELETE /purchase-orders/{id}` 2) [API] hapus PO `ordered` | Draft `TC081`; PO TC-071 | Langkah 1: "Draft PO-… dihapus.", [DB] PO dan itemnya terhapus; langkah 2: "Hanya PO berstatus Draft yang boleh dihapus. Gunakan Batalkan untuk PO lain." | P0 |
| TC-082 | TS-35 | PO-013 | [UI] Batalkan PO `ordered` tanpa penerimaan → `POST /purchase-orders/{id}/cancel` | PO `TC082` | Pesan "PO dibatalkan. Stok tidak terpengaruh."; status Dibatalkan; stok varian tidak berubah | P1 |
| TC-083 | TS-35 | PO-014 | 1) H-06 qty 10 + H-07 terima 3 (status `partial`) 2) [API] batalkan | Varian `TC083-A` | Pesan "PO dengan status ini tidak dapat dibatalkan."; status tetap `partial` | P0 |
| TC-084 | TS-35 | PO-015 | 1) [UI] Tutup PO `partial` TC-083 → `POST /purchase-orders/{id}/close` 2) [API] tutup PO `ordered` | PO TC-083; PO `TC084` (`ordered`) | Langkah 1: "PO berhasil ditutup sebagian. Sisa barang tidak dapat diterima lagi.", status `closed_partial`; langkah 2: "Hanya PO berstatus Diterima Sebagian yang dapat ditutup." | P0 |
| TC-085 | TS-36 | PO-016 | [UI] Di `/purchase-orders`: cari nomor PO, filter status, filter rentang tanggal | PO TC-070 s.d. TC-084 | Hasil sesuai kriteria; kartu jumlah per status sama dengan [DB] | P2 |
| TC-086 | TS-37 | PO-017 | 1) PO `ordered` varian `TC086-A` @1200 2) PO draft @9999 3) PO dibatalkan @8888 4) [UI] buka `/purchase-orders/create`, pilih `TC086-A` | Varian `TC086-A` | Harga beli bawaan 1.200 | P2 |

### 2.8 SC-08 Stok Masuk dan Penerimaan (TS-38 s.d. TS-44)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-087 | TS-38 | RCV-001 | [UI] Gudang buka `/stock/incoming`, tanpa PO, pilih varian, isi jumlah → `POST /stock/incoming` | Varian `TC087-A` (stok 0), qty 20 | Diarahkan ke detail dengan pesan "Stok masuk berhasil disimpan."; nomor cocok `IN-YYYYMMDD-NNN`; [DB] stok 20; pergerakan `receipt` +20 (0→20) oleh Staff Gudang E2E; `cost_price` tetap 0 | P0 |
| TC-088 | TS-39 | RCV-002 | 1) H-06 qty 10 @1000 2) [UI] Gudang buka `/stock/incoming?po={id}`, terima 4 | Varian `TC088-A` | Stok +4; [DB] `qty_received=4`; status PO `partial` | P0 |
| TC-089 | TS-39 | RCV-003 | [UI] Lanjutkan PO TC-088, terima sisa 6 | PO TC-088 | Stok +6 (total 10); `qty_received=10`; status PO `received` | P0 |
| TC-090 | TS-39 | RCV-004 | 1) PO-1 qty 10 @1000, terima 10 2) PO-2 qty 10 @2000, terima 10 3) [UI] buka `/stock` | Varian `TC090-A` (stok 0, harga pokok 0) | Setelah langkah 1 harga pokok 1.000; setelah langkah 2 harga pokok 1.500 dan stok 20; nilai persediaan baris `TC090-A` = Rp30.000 | P0 |
| TC-091 | TS-40 | RCV-005 | 1) H-06 qty 5 2) [UI] terima 7 tanpa catatan 3) ulangi dengan catatan | Varian `TC091-A`; catatan `Bonus 2 unit` | Langkah 2: "Ada jumlah yang melebihi sisa PO (kelebihan kirim). Catatan wajib diisi."; langkah 3 berhasil, `qty_received=7`, status `received` | P1 |
| TC-092 | TS-40 | RCV-006 | [API] `POST /stock/incoming` dengan `purchase_order_id` dan varian di luar PO | PO berisi `TC092-A`; dikirim `TC092-B` | Pesan berisi "tidak ada di PO"; stok `TC092-B` tidak berubah | P1 |
| TC-093 | TS-40 | RCV-007 | [UI] Gudang buka `/stock/incoming?po={id}` untuk PO draft, dibatalkan, dan `closed_partial` | PO TC-070 (sebelum dikirim), TC-082, TC-084 | Ketiganya dialihkan ke `/goods-receipts` dengan pesan "PO tidak ditemukan atau belum/sudah tidak bisa menerima barang." | P1 |
| TC-094 | TS-41 | RCV-008 | [API] `POST /stock/incoming` tanpa item | `items=[]` | Pesan "Pilih minimal satu varian." | P2 |
| TC-095 | TS-41 | RCV-009 | [API] 1) qty 0 2) qty 1 | Varian `TC095-A` | Langkah 1: "Jumlah diterima minimal satu."; langkah 2: stok +1 | P1 |
| TC-096 | TS-41 | RCV-010 | [API] 1) tanpa PO dengan supplier nonaktif 2) varian nonaktif | Supplier nonaktif `TC096 Supplier`; varian nonaktif `TC096-B` | Langkah 1: "Supplier yang dipilih sudah tidak aktif."; langkah 2: pesan berisi "tidak aktif atau sudah digabung"; stok tidak berubah | P1 |
| TC-097 | TS-42 | RCV-011 | 1) H-04 qty 8 (stok 8) 2) [UI] buka detail penerimaan, batalkan dengan alasan → `POST /stock/receipts/{id}/void` | Varian `TC097-A`; alasan `Salah input jumlah` | Pesan "Penerimaan dibatalkan. Stok dikembalikan. Catat ulang penerimaan yang benar jika diperlukan."; [DB] stok 0; pergerakan `receipt_void` −8 (8→0); status `voided` | P0 |
| TC-098 | TS-42 | RCV-012 | 1) H-04 qty 3 2) [API] void tanpa alasan 3) [UI] void dengan alasan, buka detail | Varian `TC098-A`; alasan `Barang retur` | Langkah 2: "Alasan pembatalan wajib diisi.", status tetap `posted`; langkah 3: detail menampilkan alasan, nama pembatal, dan waktu | P1 |
| TC-099 | TS-42 | RCV-013 | [UI] Lanjutan TC-090: batalkan penerimaan PO-2 | Penerimaan PO-2 TC-090 | [DB] stok 10; harga pokok kembali 1.000; `qty_received` PO-2 = 0; status PO-2 `ordered` | P0 |
| TC-100 | TS-43 | RCV-014 | [API] Void ulang penerimaan TC-097 | Penerimaan TC-097 | Pesan "Penerimaan ini sudah dibatalkan."; stok tidak berubah | P0 |
| TC-101 | TS-43 | RCV-015 | 1) H-04 qty 10 2) H-08 jual 3 3) [UI] void penerimaan | Varian `TC101-A` | Pesan "Stok … tinggal 7, kurang dari jumlah penerimaan (10). Sebagian barang sudah keluar, gunakan stok opname."; stok tetap 7 | P0 |
| TC-102 | TS-43 | RCV-016 | [UI] Void penerimaan milik PO `closed_partial` TC-084 | Penerimaan TC-083 | Pesan "PO … sudah ditutup/dibatalkan, penerimaannya tidak dapat dibatalkan."; stok tetap | P1 |
| TC-103 | TS-44 | RCV-017 | [UI] Di `/goods-receipts` cari nomor `IN-` dan nama supplier; buka detail | Penerimaan TC-088 | Hasil pencarian memuat penerimaan tersebut; detail menampilkan supplier, nomor PO, varian, jumlah, harga beli | P2 |

### 2.9 SC-09 Penjualan (TS-45 s.d. TS-51)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-104 | TS-45 | SAL-001 | [UI] 1) H-04 stok 10 2) Penjualan buka `/sales`, cari varian, tambah 3 ke keranjang, isi uang diterima, simpan → `POST /sales` | Varian `TC104-A` harga 15.000; bayar 50.000 | Pesan "Transaksi INV-… berhasil disimpan."; [DB] stok 7; pergerakan `sale` −3 (10→7) dengan referensi invoice | P0 |
| TC-105 | TS-45 | SAL-002 | [UI] 1) H-04 stok 5 2) Jual 1 unit, bayar 20.000 3) Buka detail transaksi | Varian `TC105-A` harga 12.345 | Subtotal Rp12.345; pajak 11% Rp1.358; pembulatan −Rp3; total Rp13.700; dibayar Rp20.000; kembalian Rp6.300 | P0 |
| TC-106 | TS-46 | SAL-003 | [API] Jual 3 unit dari stok 2 | Varian `TC106-A` stok 2 | Pesan "Stok … tidak mencukupi. Stok tersedia: 2."; [DB] stok 2; tidak ada transaksi baru | P0 |
| TC-107 | TS-46 | SAL-004 | [API] Jual varian TC-105 (total 13.700) dengan uang 13.000 | `amount_paid=13000` | Pesan "Uang diterima kurang dari total (Rp13.700)."; stok tidak berubah | P0 |
| TC-108 | TS-46 | SAL-005 | [API] `POST /sales` tanpa item | `items=[]` | Pesan "Keranjang penjualan masih kosong." | P1 |
| TC-109 | TS-46 | SAL-006 | [API] Jumlah 0 | `quantity=0` | Pesan "Kuantitas minimal satu." | P1 |
| TC-110 | TS-46 | SAL-007 | [API] Jual varian berstatus Tidak Aktif | Varian nonaktif `TC110-A` (stok 5) | Pesan "Produk … tidak aktif."; stok tetap 5 | P1 |
| TC-111 | TS-46 | SAL-008 | [UI] Jual seluruh stok | Varian `TC111-A` stok 5, jual 5 | Transaksi berhasil; [DB] stok 0 | P0 |
| TC-112 | TS-47 | SAL-009 | [API] `POST /sales` menyisipkan `items[0][unit_price]=1` dan `total_amount=1` | Varian `TC112-A` harga 10.000, qty 1, bayar 20.000 | Transaksi berhasil; [DB] `sale_items.unit_price=10000`; `sales.total_amount=11100` (10.000 + pajak 1.100, sudah kelipatan 100) | P0 |
| TC-113 | TS-48 | SAL-010 | [UI] Di `/sales/history`: cari nomor invoice TC-104, cari nama kasir, filter tanggal `HARI_INI`, urutkan "tertinggi" | Transaksi TC-104, TC-105 | Setiap pencarian/filter memuat transaksi yang sesuai; urutan tertinggi menempatkan total terbesar di atas | P1 |
| TC-114 | TS-48 | SAL-011 | 1) Dua transaksi baru A dan B 2) Batalkan B 3) [UI] Buka riwayat dengan filter `HARI_INI` | Varian `TC114-A` | Ringkasan pendapatan dan jumlah transaksi tidak menyertakan B; B tetap tampil berstatus dibatalkan | P1 |
| TC-115 | TS-49 | SAL-012 | [UI] Buka `/sales/history/{id}` transaksi TC-105 | Transaksi TC-105 | Tampil produk, varian, SKU, jumlah, harga satuan, subtotal, pajak, pembulatan, total, dibayar, kembalian, kasir, status selesai | P1 |
| TC-116 | TS-50 | SAL-013 | [UI] Batalkan transaksi TC-104 dengan alasan → `POST /sales/history/{id}/cancel` | Alasan `Pelanggan membatalkan` | Pesan "Transaksi berhasil dibatalkan dan stok dikembalikan."; [DB] stok `TC104-A` 10; pergerakan `sale_cancel` +3 (7→10) | P0 |
| TC-117 | TS-50 | SAL-014 | [API] 1) Batal dengan alasan 4 karakter 2) 5 karakter | Transaksi baru `TC117`; `abcd`, `abcde` | Langkah 1: "Alasan pembatalan minimal 5 karakter."; langkah 2 berhasil | P2 |
| TC-118 | TS-50 | SAL-015 | [API] Batalkan lagi transaksi TC-104 | Transaksi TC-104 | Pesan "Transaksi ini sudah dibatalkan."; [DB] stok tetap 10; tidak ada `sale_cancel` kedua | P0 |
| TC-119 | TS-50 | SAL-016 | [UI] Buka detail transaksi TC-104 | Transaksi TC-104 | Status dibatalkan, alasan "Pelanggan membatalkan", nama pembatal, dan waktu pembatalan tampil | P1 |
| TC-120 | TS-51 | SAL-017 | 1) Produk dengan varian A (pcs, stok 5) dan B (pcs, stok 4) 2) H-08 jual A 2 (A=3) 3) Admin merge A → B (B=7) 4) [UI] Penjualan batalkan transaksi langkah 2 | Produk `TC120 Produk` | Pembatalan berhasil; [DB] B = 9; A tetap `merged` dengan stok 0; pergerakan `sale_cancel` +2 tercatat pada B | P0 |

### 2.10 SC-10 Stock Opname (TS-52 s.d. TS-56)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-121 | TS-52 | OPN-001 | [UI] Gudang buka `/stock/opname/create`, pilih varian, isi hitungan, simpan draft → `POST /stock/opname` (`action=draft`) | Varian `TC121-A` stok 10, hitungan 8, catatan `cek` | Pesan "Draft opname disimpan."; status draft; [DB] stok tetap 10; tidak ada pergerakan `opname_adjustment` | P1 |
| TC-122 | TS-52 | OPN-002 | [UI] Buka draft TC-121, ubah hitungan, simpan draft → `PUT /stock/opname/{id}` | Hitungan 9 | Nilai 9 tersimpan saat draft dibuka ulang; stok tetap 10 | P1 |
| TC-123 | TS-52 | OPN-003 | [UI] Hapus draft TC-121 → `DELETE /stock/opname/{id}` | Draft TC-121 | Pesan "Draft OPN-… dihapus."; draft hilang dari daftar | P2 |
| TC-124 | TS-53 | OPN-004 | [UI] Opname baru, isi hitungan dan catatan, selesaikan (`action=finish`) | `TC124-A` stok 10 → 8 (`Rusak 2`); `TC124-B` stok 5 → 6 (`Ketemu 1`) | Pesan "Opname selesai dan penyesuaian stok berhasil dicatat."; [DB] A=8, B=6; pergerakan `opname_adjustment` −2 dan +1 berreferensi `OPN-` | P0 |
| TC-125 | TS-53 | OPN-005 | [UI] Opname dengan varian tanpa selisih, selesaikan, buka detail | `TC125-A` stok 4 → 4 (tanpa catatan) | Tidak ada pergerakan untuk `TC125-A`; detail menampilkan petugas dan waktu selesai | P1 |
| TC-126 | TS-54 | OPN-006 | [UI] Selesaikan opname dengan satu varian belum dihitung | `TC126-A` diisi, `TC126-B` kosong | Pesan "Semua varian harus memiliki hasil hitung fisik sebelum opname diselesaikan."; stok tidak berubah | P0 |
| TC-127 | TS-54 | OPN-007 | [UI] Selesaikan opname dengan selisih tanpa catatan | `TC127-A` stok 5 → 3, catatan kosong | Pesan "Catatan wajib diisi untuk varian yang memiliki selisih."; stok tetap 5 | P0 |
| TC-128 | TS-54 | OPN-008 | [API] Selesaikan opname dengan hitungan negatif | `items[0][counted]=-1` | Galat validasi pada `items.0.counted`; stok tidak berubah | P1 |
| TC-129 | TS-55 | OPN-009 | 1) [UI] Buka `/stock/opname/{id}/edit` opname selesai TC-124 2) [API] `PUT` 3) [API] `DELETE` | Opname TC-124 | Langkah 1 dialihkan ke detail; langkah 2 "Opname yang sudah selesai tidak dapat diubah."; langkah 3 "Hanya draft opname yang boleh dihapus."; stok tidak berubah | P0 |
| TC-130 | TS-56 | OPN-010 | 1) Gudang membuat satu draft `TC130` 2) [UI] Pembelian dan Penjualan buka `/stock/opname` dan `/stock/opname?status=draft` | Draft TC-130, opname selesai TC-124 | Kedua peran hanya melihat opname selesai; draft `TC130` tidak tampil; jumlah tab draft 0 | P1 |
| TC-131 | TS-56 | OPN-011 | [UI] Pembelian buka `/stock/opname/{id}` draft TC-130 | Draft TC-130 | Dialihkan ke `/stock/opname` dengan pesan "Draft opname tidak dapat diakses." | P1 |

### 2.11 SC-11 Daftar dan Riwayat Stok (TS-57, TS-58)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-132 | TS-57 | STK-001 | 1) Siapkan tiga varian 2) [UI] buka `/stock`, baca kartu ringkasan, gunakan filter status | `TC132-A` stok 10 reorder 5; `TC132-B` stok 3 reorder 5; `TC132-C` stok 0 reorder 5 | Kartu tersedia/menipis/habis sama dengan [DB] menurut definisi `StockController.php:36-53`; filter tersedia/menipis/habis menampilkan A/B/C masing-masing | P1 |
| TC-133 | TS-57 | STK-002 | [UI] Baca nilai persediaan total dan nilai baris `TC090-A` | Varian TC-090 | Nilai total = Σ(stok positif × harga pokok) varian aktif menurut [DB]; nilai baris = stok × harga pokok | P1 |
| TC-134 | TS-57 | STK-003 | [UI] Cari SKU dan filter kategori; periksa varian nonaktif dan varian sumber merge | `TC132-A`; varian nonaktif TC-110; sumber merge TC-158 | Pencarian dan filter benar; varian nonaktif dan sumber merge tidak tampil | P1 |
| TC-135 | TS-58 | STK-004 | [UI] Buka `/stock/history?variant={id}` untuk varian yang mengalami seluruh jenis pergerakan | Varian target TC-120 (sale, sale_cancel, merge_adjustment) dan `TC135-A` (receipt, receipt_void, opname_adjustment) | Setiap jenis pergerakan tampil dengan stok sebelum/sesudah, petugas, dan referensi; untuk setiap varian, stok sesudah suatu baris = stok sebelum baris berikutnya | P0 |
| TC-136 | TS-58 | STK-005 | [UI] Untuk varian `TC135-A`, hitung baris pada filter Masuk, Keluar, Penyesuaian, dan tanpa filter | Varian `TC135-A` | Masuk + Keluar + Penyesuaian = total; tidak ada baris yang muncul di dua filter | P1 |
| TC-137 | TS-58 | STK-006 | [UI] Cari `INV-` TC-105, `IN-` TC-087, dan `OPN-` TC-124 | Dokumen TC-105, TC-087, TC-124 | Setiap pencarian menampilkan pergerakan dari dokumen tersebut | P1 |
| TC-138 | TS-58 | STK-007 | [UI] Lihat kolom referensi pergerakan pembatalan | Pembatalan TC-116 dan void TC-097 | Tampil "Batal INV-…" dan "Batal IN-…" | P2 |

### 2.12 SC-12 Reorder Point (TS-59, TS-60)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-139 | TS-59 | ROP-001 | [UI] Buka `/reorder`, cari varian TC-132 | `TC132-A/B/C` | A berstatus aman (label "Tersedia"), B menipis, C habis | P1 |
| TC-140 | TS-59 | ROP-002 | [UI] Buka `/reorder` tanpa filter | Data seluruh run | Varian habis tampil sebelum menipis, menipis sebelum aman; jumlah peringatan = jumlah varian aktif dengan stok ≤ reorder point menurut [DB] | P1 |
| TC-141 | TS-60 | ROP-003 | [UI] Pembelian ubah reorder point satu varian, simpan → `PUT /reorder` | `TC141-A` reorder 5 → 12 | Pesan "1 reorder point berhasil disimpan."; [DB] reorder 12 | P1 |
| TC-142 | TS-60 | ROP-004 | [API] Reorder point −1, lalu 2.5 | `TC141-A` | "Reorder point tidak boleh kurang dari 0." dan "Reorder point harus bilangan bulat."; nilai tetap 12 | P2 |
| TC-143 | TS-60 | ROP-005 | [API] Reorder point 1.000.000 lalu 1.000.001 | `TC141-A` | 1.000.000 tersimpan; 1.000.001 ditolak "Reorder point terlalu besar." | P2 |
| TC-144 | TS-60 | ROP-006 | [API] Ubah reorder point varian nonaktif | Varian nonaktif TC-110 | Pesan "Ada varian yang tidak ditemukan atau sudah tidak aktif. Muat ulang halaman lalu coba lagi."; nilai tidak berubah | P1 |
| TC-145 | TS-60 | ROP-007 | [UI] Admin ubah reorder point | `TC145-A` reorder 5 → 8 | Tersimpan; pesan "1 reorder point berhasil disimpan." | P1 |

### 2.13 SC-13 Notifikasi Stok (TS-61 s.d. TS-63)

Prasyarat PK-01. Setiap TC mencatat penanda waktu sebelum aksi dan hanya membaca entri log setelah penanda tersebut (H-11).

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-146 | TS-61 | NTF-001 | 1) H-04 stok 2 (reorder 0) 2) H-08 jual 2 3) [LOG] baca email | Varian `TC146-A` | Satu email berjudul "[Stok Habis] 1 varian" memuat nama `TC146-A` dan stok 0 | P1 |
| TC-147 | TS-61 | NTF-002 | [LOG] Periksa penerima email TC-146 | Email TC-146 | Penerima memuat admin@, gudang@, pembelian@ test.com; **tidak** memuat nonaktif@test.com dan penjualan@test.com | P1 |
| TC-148 | TS-62 | NTF-003 | 1) H-04 stok 6 (reorder 5) 2) H-08 jual 1 3) [LOG] | Varian `TC148-A` | Email "[Perlu Reorder] 1 varian" berisi "Batas reorder: 5", penerima Admin dan Staff Pembelian saja | P1 |
| TC-149 | TS-62 | NTF-004 | 1) Lanjutan TC-148: jual 1 lagi (5 → 4) 2) [LOG] | Varian `TC148-A` | Tidak ada email "[Perlu Reorder]" baru untuk `TC148-A` | P2 |
| TC-150 | TS-63 | NTF-005 | 1) H-04 stok masuk 2) [LOG] | Varian `TC150-A` qty 7 | Email "[Stok Masuk] IN-…" berisi "Masuk +7" kepada Admin dan Staff Gudang | P2 |

### 2.14 SC-14 Rename (TS-64 s.d. TS-66)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-151 | TS-64 | RNM-001 | [UI] Gudang buka detail produk, ubah nama dengan alasan → `PATCH /products/{id}/rename` | `TC151 Gerinda` → `TC151 Gerinda Tangan`, alasan `Koreksi ejaan` | Pesan 'Nama produk diubah dari "TC151 Gerinda" menjadi "TC151 Gerinda Tangan".'; [DB] `product_rename_logs` berisi entity `product`, nama lama/baru, alasan, `changed_by`=Staff Gudang E2E, `changed_at`; riwayat tampil di detail produk | P0 |
| TC-152 | TS-65 | RNM-002 | [UI] Ubah nama varian → `PATCH /products/{id}/variants/{vid}/rename` | Varian `TC152-A` `Kecil` → `Ukuran Kecil` | Pesan 'Nama varian diubah dari "Kecil" menjadi "Ukuran Kecil".'; [DB] log entity `variant` dengan `variant_id` | P0 |
| TC-153 | TS-65 | RNM-003 | 1) H-04 dan H-08 untuk varian 2) catat jumlah `sale_items` dan `stock_movements` 3) rename varian 4) [UI] buka detail penjualan dan `/stock/history?variant={id}` | Varian `TC153-A` `Lama` → `Baru` | Detail penjualan dan riwayat stok menampilkan nama `Baru`; [DB] jumlah `sale_items` dan `stock_movements` varian tidak berubah | P0 |
| TC-154 | TS-66 | RNM-004 | [UI] Rename produk dengan nama yang sama | `TC151 Gerinda Tangan` | Pesan "Nama baru sama dengan nama saat ini."; tidak ada log baru | P2 |
| TC-155 | TS-66 | RNM-005 | [API] Rename dengan nama kosong | `name=""` | Pesan "Nama baru wajib diisi." | P1 |
| TC-156 | TS-66 | RNM-006 | [UI] 1) Rename produk ke nama produk lain 2) Rename varian ke nama varian lain di produk yang sama | `TC038 Gerinda Tangan`; varian `TC156-B` | Langkah 1 "Nama produk sudah digunakan."; langkah 2 "Nama varian sudah dipakai di produk ini." | P1 |
| TC-157 | TS-66 | RNM-007 | [API] Rename varian sumber merge TC-158 | Varian sumber TC-158 | Pesan "Varian yang sudah digabung tidak dapat diubah namanya."; nama tetap | P1 |

### 2.15 SC-15 Merge (TS-67 s.d. TS-70)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-158 | TS-67 | MRG-001 | [UI] Admin buka `/products/{id}/variants/merge`, pilih tujuan B dan sumber A, isi alasan → `POST .../merge` | `TC158-A` (pcs, stok 5), `TC158-B` (pcs, stok 3); alasan `Duplikat dari Accurate` | Pesan '1 varian berhasil digabung ke "…". 5 unit stok dipindahkan.'; [DB] B=8; A `status=merged`, stok 0, `merged_into_variant_id`=B; `product_merge_logs` berisi sumber A dengan `stock_transferred=5`; pergerakan `merge_adjustment` −5 (A, 5→0) dan +5 (B, 3→8) | P0 |
| TC-159 | TS-67 | MRG-002 | 1) Kasus a: tujuan stok 0 harga pokok 0; sumber 5 unit @1.000 (via PO) 2) Kasus b: tujuan 10 @2.000; sumber 10 @1.000 3) merge masing-masing | Produk `TC159a`, `TC159b` | Kasus a: harga pokok tujuan 1.000, stok 5; kasus b: harga pokok tujuan 1.500, stok 20 | P0 |
| TC-160 | TS-68 | MRG-003 | 1) Varian A punya penerimaan & penjualan 2) merge A → B 3) [UI] buka detail penjualan dan `/stock/history?variant=A` | Produk `TC160 Produk` | Detail penjualan tetap menampilkan item A; riwayat A menampilkan pergerakan lama ditambah `merge_adjustment` | P0 |
| TC-161 | TS-68 | MRG-004 | 1) Jual A 2 unit dan B 3 unit `HARI_INI` 2) merge A → B 3) [UI] Admin buka dashboard rentang `HARI_INI` | Produk `TC161 Produk` | Produk `TC161 Produk` muncul **satu kali** di produk terlaris dengan jumlah terjual 5 | P1 |
| TC-162 | TS-69 | MRG-005 | [API] Merge dengan tujuan juga berada di daftar sumber | tujuan A, sumber [A, B] | Pesan "Varian tujuan tidak boleh ikut dipilih sebagai varian yang digabungkan."; tidak ada perubahan | P1 |
| TC-163 | TS-69 | MRG-006 | [UI] Merge sumber satuan `box` ke tujuan `pcs` | `TC163-A` box, `TC163-B` pcs | Pesan berisi "berbeda dengan varian tujuan"; tidak ada perubahan | P0 |
| TC-164 | TS-69 | MRG-007 | [UI] 1) Sumber ada di PO draft, merge 2) Sumber ada di draft opname, merge | `TC164-A` | Langkah 1: pesan berisi "masih ada di Purchase Order yang belum selesai"; langkah 2: pesan berisi "masih ada di dokumen stock opname yang belum selesai" | P0 |
| TC-165 | TS-69 | MRG-008 | [API] Merge ke tujuan berstatus Tidak Aktif | `TC165-B` nonaktif | Pesan "Varian tujuan harus berstatus Aktif." | P1 |
| TC-166 | TS-69 | MRG-009 | [UI] Buka halaman merge produk dengan satu varian | `TC166 Produk` | Dialihkan ke detail produk dengan pesan "Penggabungan membutuhkan minimal dua varian yang belum digabung dan minimal satu varian berstatus Aktif." | P2 |
| TC-167 | TS-70 | MRG-010 | [UI] 1) Gudang buka detail produk dan ajukan penggabungan 2) Admin melihat pengajuan dan menyetujui | Produk `TC167 Produk` dengan dua varian pcs | Gudang dapat mengirim pengajuan; Admin dapat menyetujui dan merge dijalankan *(needs-clarification, GAP-02; **dibatalkan oleh CR-01 setelah Test 1**)* | P1 |

### 2.16 SC-16 Migrasi Accurate (TS-71 s.d. TS-75)

Fixture CSV di `tests/e2e/fixtures/` memakai pemisah `;` sesuai template.

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-168 | TS-71 | ACC-001 | [API] Gudang `GET /accurate-migration/template` | — | 200, `Content-Type: text/csv`; baris header `kode_barang;nama_barang;satuan;stok;harga_jual;kategori` | P2 |
| TC-169 | TS-71 | ACC-002 | [UI] Gudang unggah `acc-valid.csv` → `POST /accurate-migration/import` | 3 baris `TC169-01..03` | Diarahkan ke halaman batch dengan pesan "3 item Accurate berhasil diimpor sebagai batch #N."; ketiga item berstatus belum dipetakan; [DB] tidak ada perubahan `current_stock` | P1 |
| TC-170 | TS-72 | ACC-003 | [UI] Unggah ulang `acc-valid.csv` | Berkas TC-169 | Pesan "File ini identik dengan batch #N (acc-valid.csv) yang sudah diimpor." | P1 |
| TC-171 | TS-72 | ACC-004 | [UI] Unggah `acc-duplikat.csv` (satu kode dari TC-169 + satu kode baru) | `TC169-01`, `TC171-01` | Batch baru dengan 1 item; laporan kesalahan "Kode sudah pernah diimpor (batch #N)." untuk `TC169-01` | P1 |
| TC-172 | TS-72 | ACC-005 | [UI] Unggah `acc-stok-invalid.csv` | Stok `-5`, `2,5`, `0.500`, dan satu baris valid `TC172-OK` | Hanya `TC172-OK` diimpor; kesalahan "Stok tidak boleh negatif." dan "Stok harus bilangan bulat (ditemukan "2,5")." serta "… (ditemukan "0.500")." | P0 |
| TC-173 | TS-72 | ACC-006 | [UI] Unggah `acc-format-angka.csv`, lalu [DB] baca item | Stok `1.250`; harga `1.250,50`; harga `0.500` | [DB] stok 1250; harga 1250.50; harga 0.50 | P0 |
| TC-174 | TS-73 | ACC-007 | [UI] Petakan item ke varian aktif → `POST .../items/{id}/map`, lalu verifikasi → `.../verify` | Item `TC169-01` → varian `TC174-A` | Pesan 'Item "TC169-01" dipetakan dan menunggu verifikasi.' lalu 'Item "TC169-01" terverifikasi.'; status Terverifikasi | P1 |
| TC-175 | TS-73 | ACC-008 | [UI] Petakan `TC169-02`, lalu batalkan pemetaan → `.../unmap` | Item `TC169-02` | Pesan 'Pemetaan item "TC169-02" dibatalkan.'; status belum dipetakan | P1 |
| TC-176 | TS-73 | ACC-009 | [UI] 1) Tolak `TC169-03` tanpa alasan 2) dengan alasan | Alasan `Barang tidak dijual lagi` | Langkah 1 "Alasan penolakan wajib diisi."; langkah 2 'Item "TC169-03" ditolak dan tidak ikut dimigrasikan.' | P1 |
| TC-177 | TS-73 | ACC-010 | 1) [API] Gudang `POST .../items/{id}/reopen` 2) [UI] Admin buka kembali `TC169-01` (terverifikasi) dan `TC169-03` (ditolak) | Item TC-174, TC-176 | Langkah 1: 403; langkah 2: `TC169-01` menjadi menunggu verifikasi, `TC169-03` menjadi belum dipetakan | P1 |
| TC-178 | TS-74 | ACC-011 | [UI] Admin pilih "buat varian" pada item `TC171-01` dengan produk baru → `POST .../create-variant` | Produk `TC178 Produk Accurate`, varian `Standar`, SKU `TC178-A`, satuan `pcs`, harga 5000 | Pesan 'Varian "Standar" dibuat dan dipetakan. Menunggu verifikasi.'; [DB] produk & varian baru (stok 0, reorder 0); item berstatus dipetakan | P1 |
| TC-179 | TS-74 | ACC-012 | [API] Gudang `POST .../create-variant` | Item `TC172-OK` | 403; [DB] tidak ada varian baru | P1 |
| TC-180 | TS-75 | ACC-013 | 1) Petakan `TC172-OK` ke `TC180-A` 2) Admin nonaktifkan `TC180-A` 3) [UI] verifikasi `TC172-OK` 4) Petakan `TC173-01` ke `TC180-C` dan `TC173-02` ke `TC180-B` (batch yang sama), Admin nonaktifkan `TC180-C`, lalu [UI] centang keduanya dan klik "Verifikasi yang dicentang" | Varian `TC180-A`, `TC180-B`, `TC180-C` | Langkah 3: pesan berisi "tidak aktif atau sudah digabung. Petakan ulang sebelum verifikasi."; langkah 4: "1 item diverifikasi. 1 item dilewati (…)" | P2 |

### 2.17 SC-17 Dashboard (TS-76 s.d. TS-78)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-181 | TS-76 | DSH-001 | [UI] Admin buka `/`, baca kartu metrik; bandingkan dengan [DB] | Data seluruh run | Total produk aktif, total stok, menipis, habis, item tergabung, operasi merge, dan total PO sama dengan kueri [DB] berdefinisi sama (`DashboardController.php:55-112`) | P1 |
| TC-182 | TS-76 | DSH-002 | 1) [UI] Baca jumlah & nilai penjualan rentang `HARI_INI` 2) Batalkan satu transaksi baru `TC182` 3) baca lagi | Transaksi `TC182` | Langkah 1 sama dengan Σ transaksi `completed` hari ini [DB]; setelah pembatalan, jumlah berkurang 1 dan nilai berkurang sebesar total transaksi tersebut | P1 |
| TC-183 | TS-77 | DSH-003 | [UI] 1) `/?start=HARI_INI&end=HARI_INI-1` 2) rentang 91 hari 3) rentang 90 hari | — | Langkah 1 "Tanggal akhir tidak boleh sebelum tanggal mulai."; langkah 2 "Rentang maksimal 90 hari."; langkah 3 dashboard tampil | P2 |
| TC-184 | TS-78 | DSH-004 | [UI] Admin memuat `/` tiga kali; ukur `loadEventEnd − startTime` (Navigation Timing) | Data seluruh run; PK-04 | Ketiga pengukuran < 3.000 ms | P1 |

### 2.18 SC-18 Ekspor PDF (TS-79 s.d. TS-83)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-185 | TS-79 | PDF-001 | [API] Penjualan `GET /sales/history/export/pdf?start=HARI_INI&end=HARI_INI`; H-12 | Transaksi TC-104 (batal) dan TC-105 (selesai) | 200, `application/pdf`, diawali `%PDF`; teks memuat nomor invoice keduanya; ringkasan pendapatan sama dengan Σ transaksi `completed` [DB] | P1 |
| TC-186 | TS-80 | PDF-002 | [API] Gudang `GET /stock/history/export/pdf?type=masuk`; H-12 | Data seluruh run | 200, PDF valid; memuat nomor `IN-`; tidak memuat nomor `INV-` | P2 |
| TC-187 | TS-81 | PDF-003 | [API] `GET /stock/receipts/{id}/export/pdf` untuk penerimaan aktif TC-087 dan dibatalkan TC-097 | Penerimaan TC-087, TC-097 | Keduanya 200 dan PDF valid; PDF TC-097 menunjukkan status dibatalkan | P2 |
| TC-188 | TS-82 | PDF-004 | [API] `GET /stock/opname/{id}/export/pdf` opname selesai | Opname TC-124 | 200, PDF valid, memuat nomor `OPN-` dan varian `TC124-A`, `TC124-B` | P1 |
| TC-189 | TS-82 | PDF-005 | [API] `GET /stock/opname/{id}/export/pdf` opname draft (oleh Gudang) | Draft TC-130 | 403 | P1 |
| TC-190 | TS-83 | PDF-006 | [API] Pembelian `GET /purchase-orders/{id}/export/pdf` | PO-2 TC-090 (penerimaannya dibatalkan TC-099) dan PO TC-088 | 200, PDF valid; PDF PO TC-088 memuat nomor `IN-`-nya; PDF PO-2 TC-090 tidak memuat nomor `IN-` yang dibatalkan | P2 |

### 2.19 SC-19 s.d. SC-21 Pelengkap (TS-84 s.d. TS-86)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-191 | TS-84 | PRF-001 | [UI] Login U-PRF, buka `/profile`, ubah nama dan email → `PUT /profile`; logout; login dengan email baru | Nama `TC191 Profil`, email `tc191@test.com` | Pesan "Profil berhasil diperbarui."; nama baru tampil; login dengan email baru berhasil | P2 |
| TC-192 | TS-84 | PRF-002 | [UI] Ubah email profil menjadi email pengguna lain | `admin@test.com` | Ditolak dengan galat validasi pada email; [DB] email tetap | P1 |
| TC-193 | TS-84 | PRF-003 | [API] `PUT /profile` dengan nama/email sah ditambah `role=admin` dan `is_active=0`; lalu `GET /signup` | Akun TC-191 | [DB] `role` tetap `staff_penjualan`, `is_active` tetap 1; `GET /signup` = 403 | P0 |
| TC-194 | TS-85 | LOC-001 | [UI] Buka `/locale/en` lalu `/`; ulangi untuk `de` dan `ar` | — | Atribut `<html lang>` menjadi `en`, lalu `de`; untuk `ar`, `dir="rtl"` | P2 |
| TC-195 | TS-85 | LOC-002 | [UI] Buka `/locale/xx` | — | Dialihkan kembali tanpa error (bukan 500); `<html lang>` tidak berubah | P2 |
| TC-196 | TS-86 | TPL-001 | [API] U-JUAL dan U-ADM `GET` 13 route: `/calendar`, `/form-elements`, `/basic-tables`, `/blank`, `/error-404`, `/line-chart`, `/bar-chart`, `/alerts`, `/avatars`, `/badge`, `/buttons`, `/image`, `/videos` | — | Tidak ada yang mengembalikan 200 (diharapkan 404 atau 403) | P2 |

### 2.20 SC-22 Integrasi Lintas Modul (TS-87 s.d. TS-89)

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-197 | TS-87 | INT-001 | 1) Pembelian: PO 20 @1.000, kirim 2) Gudang: terima 12 3) Penjualan: jual 9 4) Penjualan: batalkan penjualan 5) Gudang: opname hitung 11 (`1 rusak`) 6) [UI] periksa `/stock`, `/stock/history?variant`, `/reorder`, `/purchase-orders/{id}`, dashboard | Varian `TC197-A` reorder 5 | Stok akhir 11; nilai persediaan baris Rp11.000; riwayat 4 baris berantai 0→12→3→12→11; reorder berstatus aman; PO `partial` dengan diterima 12; total stok dashboard sama dengan [DB] | P0 |
| TC-198 | TS-88 | INT-002 | 1) Varian TC-178 (hasil migrasi) 2) Gudang: stok masuk 5 3) Penjualan: jual 2 | Varian `TC178-A` | Stok masuk dan penjualan berhasil; stok 3; item Accurate tetap terhubung ke varian | P2 |
| TC-199 | TS-89 | INT-003 | [DB] Setelah seluruh TC lain selesai: untuk setiap varian bandingkan `current_stock` dengan Σ `qty_change` pergerakannya; cari `current_stock < 0` | Seluruh varian | Tidak ada selisih; tidak ada stok negatif | P0 |

### 2.21 SC-23 Transaksi Bersamaan (TS-90 s.d. TS-92)

Prasyarat PK-02. Dua konteks `request` dengan sesi masing-masing mengirim permintaan secara bersamaan (`Promise.all`).

| ID TC | ID TS | Calon | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Prioritas |
|---|---|---|---|---|---|---|
| TC-200 | TS-90 | CON-001 | [API] Dua sesi Penjualan mengirim `POST /sales` qty 1 bersamaan | Varian `TC200-A` stok 1 | Tepat satu transaksi tersimpan; [DB] stok 0 (tidak negatif); satu pergerakan `sale` | P0 |
| TC-201 | TS-91 | CON-002 | [API] Dua sesi mengirim `POST /sales/history/{id}/cancel` bersamaan untuk transaksi qty 2 | Varian `TC201-A` | [DB] stok bertambah tepat 2; satu pergerakan `sale_cancel` | P1 |
| TC-202 | TS-92 | CON-003 | [API] Dua sesi Gudang mengirim `POST /stock/receipts/{id}/void` bersamaan untuk penerimaan qty 5 | Varian `TC202-A` | [DB] stok berkurang tepat 5; satu pergerakan `receipt_void` | P1 |

---

## 3. Ringkasan

### 3.1 Jumlah Test Case per Prioritas

| Prioritas | Jumlah |
|---|---:|
| P0 | 75 |
| P1 | 92 |
| P2 | 35 |
| **Total** | **202** |

### 3.2 Jumlah Test Case per Lapis

| Lapis | Jumlah | Keterangan |
|---|---:|---|
| [UI] | 123 | Seluruh aksi utama melalui antarmuka (prasyarat boleh lewat helper) |
| [API] | 71 | Termasuk 7 TC yang seluruh langkahnya memakai helper HTTP (TC-146 s.d. TC-150, TC-159, TC-198) |
| [UI] + [API] | 7 | Satu TC memakai kedua lapis pada langkah yang berbeda |
| [DB] saja | 1 | TC-199 (pemeriksaan invarian) |
| **Total** | **202** | |

### 3.3 Ketergantungan Antar Test Case

Beberapa TC memakai data hasil TC lain agar alur realistis. Urutan eksekusi pada Playwright mengikuti ketergantungan ini (satu berkas spesifikasi per modul, mode `serial`).

| TC | Bergantung pada |
|---|---|
| TC-048 | TC-151 |
| TC-059, TC-060, TC-134, TC-157 | TC-158 |
| TC-089 | TC-088 |
| TC-099, TC-133, TC-190 | TC-090 |
| TC-093 | TC-070, TC-082, TC-084 |
| TC-102 | TC-083, TC-084 |
| TC-107 | TC-105 |
| TC-113, TC-116, TC-118, TC-119, TC-185 | TC-104 |
| TC-122, TC-123 | TC-121 |
| TC-129, TC-188 | TC-124 |
| TC-131, TC-189 | TC-130 |
| TC-135 | TC-120 |
| TC-137 | TC-087, TC-105, TC-124 |
| TC-138 | TC-097, TC-116 |
| TC-139 | TC-132 |
| TC-142, TC-143 | TC-141 |
| TC-144 | TC-110 |
| TC-147 | TC-146 |
| TC-149 | TC-148 |
| TC-154, TC-156 | TC-151, TC-038 |
| TC-170, TC-171 | TC-169 |
| TC-174 s.d. TC-177, TC-180 | TC-169, TC-171, TC-172 |
| TC-187 | TC-087, TC-097 |
| TC-192, TC-193 | TC-191 |
| TC-198 | TC-178 |
| TC-199 | Seluruh TC lain (dijalankan paling akhir) |
| TC-034 s.d. TC-036 | TC-033 (fitur gap) |

## Riwayat Perubahan

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 6 Desember 2026 | Draf awal, disetujui |
| 1.1 | 6 Desember 2026 | Koreksi **sebelum** eksekusi Test 1, ditemukan saat penulisan script: (a) PK-02 memakai dua instance `php artisan serve` (port 8011/8012) sebagai pengganti server Laragon; (b) data uji TC-180 langkah 4 diganti ke dua item dari batch yang sama (TC173-01, TC173-02) karena verifikasi massal bekerja per batch, sedangkan TC172-OK dan TC169-02 berada di batch berbeda; (c) TC-139 memperjelas bahwa kategori "aman" berlabel "Tersedia" di antarmuka. Tidak ada perubahan pada Hasil yang Diharapkan |
