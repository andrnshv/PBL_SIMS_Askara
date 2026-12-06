# Ringkasan test-1

Mulai: 2026-12-06T10:37:32.335Z · Durasi: 978 detik

| Status | Jumlah | Persentase |
|---|---:|---:|
| Pass | 189 | 93.56% |
| Fail | 13 | 6.44% |
| Not Run | 0 | 0.00% |
| Total | 202 | 100% |

| ID TC | Calon | Status | Galat / Catatan | Bukti |
|---|---|---|---|---|
| TC-001 | AUTH-001 | Fail | Error: expect(locator).toContainText(expected) failed \| Locator: locator('body') \| Timeout: 10000ms \| - Expected substring  -   1 \| + Received string     + 593 \| - Berhasil login. | `docs/evidence/test-1/artifacts/01-auth-TC-001-AUTH-001-Admin-login-mendarat-di-dashboard/test-failed-1.png`<br>`docs/evidence/test-1/artifacts/01-auth-TC-001-AUTH-001-Admin-login-mendarat-di-dashboard/trace.zip` |
| TC-002 | AUTH-002 | Pass |  |  |
| TC-003 | AUTH-003 | Pass |  |  |
| TC-004 | AUTH-004 | Pass |  |  |
| TC-005 | AUTH-005 | Pass | catatan: Halaman masuk hanya menampilkan $errors->first() (signin.blade.php:28). |  |
| TC-006 | AUTH-006 | Pass |  |  |
| TC-007 | AUTH-007 | Pass |  |  |
| TC-008 | AUTH-008 | Pass |  |  |
| TC-009 | AUTH-009 | Pass |  |  |
| TC-010 | AUTH-010 | Pass |  |  |
| TC-011 | AUTH-011 | Pass |  |  |
| TC-012 | AUTH-012 | Pass |  |  |
| TC-013 | AUTH-013 | Pass |  |  |
| TC-014 | AUTH-014 | Pass |  |  |
| TC-015 | AUTH-015 | Pass |  |  |
| TC-016 | AUTH-016 | Pass | validasi peramban: password: Please lengthen this text to 8 characters or more (you are currently using 7 characters). \| password_confirmation: Please lengthen this text to 8 characters or more (you are currently using 7 characters). |  |
| TC-017 | AUTH-017 | Pass |  |  |
| TC-018 | AUTH-018 | Pass |  |  |
| TC-019 | AUTH-019 | Pass |  |  |
| TC-020 | RBAC-001 | Pass |  |  |
| TC-021 | RBAC-002 | Pass |  |  |
| TC-022 | RBAC-003 | Pass |  |  |
| TC-023 | RBAC-004 | Pass |  |  |
| TC-024 | RBAC-005 | Pass |  |  |
| TC-025 | RBAC-006 | Pass | menu penjualan: MENU Dashboard Ecommerce Transaksi Penjualan Riwayat Penjualan Daftar Produk Stok Reorder Point User Profile Manage Your Inventory, Boost Your Sales, Grow Your Business.; menu gudang: MENU Dashboard Ecommerce Daftar Produk Stok Migrasi Accurate Reorder Point User Profile Manage Your  |  |
| TC-026 | RBAC-007 | Pass |  |  |
| TC-027 | RBAC-008 | Pass |  |  |
| TC-028 | RBAC-009 | Pass |  |  |
| TC-029 | RBAC-010 | Pass |  |  |
| TC-030 | RBAC-011 | Pass |  |  |
| TC-031 | RBAC-012 | Pass |  |  |
| TC-032 | RBAC-013 | Pass |  |  |
| TC-033 | AKUN-001 | Fail | Error: Fitur tidak tersedia: tidak ada menu daftar/kelola akun selain "Tambah Akun" (GAP-01, FR-02). \| expect(received).toBeTruthy() \| Received: undefined \|   17 \|         .evaluateAll((as) => as.map((a) => ({ href: a.href, text: a.textContent.replace(/\s+/g, ' ').trim() }))); \|   18 \|     con | `docs/evidence/test-1/artifacts/03-akun-TC-033-AKUN-001-Ad-1cfa2-un-beserta-peran-dan-status/test-failed-1.png`<br>`docs/evidence/test-1/artifacts/03-akun-TC-033-AKUN-001-Ad-1cfa2-un-beserta-peran-dan-status/trace.zip` |
| TC-034 | AKUN-002 | Fail | Error: Fitur tidak tersedia: tidak ada menu daftar/kelola akun selain "Tambah Akun" (GAP-01, FR-02). \| expect(received).toBeTruthy() \| Received: undefined \|   17 \|         .evaluateAll((as) => as.map((a) => ({ href: a.href, text: a.textContent.replace(/\s+/g, ' ').trim() }))); \|   18 \|     con | `docs/evidence/test-1/artifacts/03-akun-TC-034-AKUN-002-Ad-bf40c-h-nama-email-dan-peran-akun/test-failed-1.png`<br>`docs/evidence/test-1/artifacts/03-akun-TC-034-AKUN-002-Ad-bf40c-h-nama-email-dan-peran-akun/trace.zip` |
| TC-035 | AKUN-003 | Fail | Error: Fitur tidak tersedia: tidak ada menu daftar/kelola akun selain "Tambah Akun" (GAP-01, FR-02). \| expect(received).toBeTruthy() \| Received: undefined \|   17 \|         .evaluateAll((as) => as.map((a) => ({ href: a.href, text: a.textContent.replace(/\s+/g, ' ').trim() }))); \|   18 \|     con | `docs/evidence/test-1/artifacts/03-akun-TC-035-AKUN-003-Ad-28225--sehingga-tidak-dapat-login/test-failed-1.png`<br>`docs/evidence/test-1/artifacts/03-akun-TC-035-AKUN-003-Ad-28225--sehingga-tidak-dapat-login/trace.zip` |
| TC-036 | AKUN-004 | Fail | Error: Fitur tidak tersedia: tidak ada menu daftar/kelola akun selain "Tambah Akun" (GAP-01, FR-02). \| expect(received).toBeTruthy() \| Received: undefined \|   17 \|         .evaluateAll((as) => as.map((a) => ({ href: a.href, text: a.textContent.replace(/\s+/g, ' ').trim() }))); \|   18 \|     con | `docs/evidence/test-1/artifacts/03-akun-TC-036-AKUN-004-Admin-mengaktifkan-kembali-akun/test-failed-1.png`<br>`docs/evidence/test-1/artifacts/03-akun-TC-036-AKUN-004-Admin-mengaktifkan-kembali-akun/trace.zip` |
| TC-037 | AKUN-005 | Fail | Error: Fitur tidak tersedia: tidak ada menu daftar/kelola akun selain "Tambah Akun" (GAP-01, FR-02). \| expect(received).toBeTruthy() \| Received: undefined \|   17 \|         .evaluateAll((as) => as.map((a) => ({ href: a.href, text: a.textContent.replace(/\s+/g, ' ').trim() }))); \|   18 \|     con | `docs/evidence/test-1/artifacts/03-akun-TC-037-AKUN-005-Ad-94e48-nonaktifkan-akunnya-sendiri/test-failed-1.png`<br>`docs/evidence/test-1/artifacts/03-akun-TC-037-AKUN-005-Ad-94e48-nonaktifkan-akunnya-sendiri/trace.zip` |
| TC-038 | PRD-001 | Pass |  |  |
| TC-039 | PRD-002 | Pass |  |  |
| TC-040 | PRD-003 | Pass |  |  |
| TC-041 | PRD-004 | Pass |  |  |
| TC-042 | PRD-005 | Pass |  |  |
| TC-043 | PRD-006 | Pass |  |  |
| TC-044 | PRD-007 | Pass |  |  |
| TC-045 | PRD-008 | Pass |  |  |
| TC-046 | PRD-009 | Pass |  |  |
| TC-047 | PRD-010 | Fail | Error: kata kunci % menampilkan produk yang namanya tidak mengandung % \| expect(received).toBe(expected) // Object.is equality \| Expected: 0 \| Received: 12 \|   145 \|     await ctx.close(); \|   146 \|     test.info().annotations.push({ type: 'catatan PK-03', description: `Total produk ${total}; | `docs/evidence/test-1/artifacts/04-products-TC-047-PRD-010-b175a--menampilkan-seluruh-produk/test-failed-1.png`<br>`docs/evidence/test-1/artifacts/04-products-TC-047-PRD-010-b175a--menampilkan-seluruh-produk/trace.zip` |
| TC-048 | PRD-011 | Pass |  |  |
| TC-049 | VAR-001 | Pass |  |  |
| TC-050 | VAR-002 | Pass |  |  |
| TC-051 | VAR-003 | Pass |  |  |
| TC-052 | VAR-004 | Pass |  |  |
| TC-053 | VAR-005 | Pass |  |  |
| TC-054 | VAR-006 | Pass |  |  |
| TC-055 | VAR-007 | Pass |  |  |
| TC-056 | VAR-008 | Pass |  |  |
| TC-057 | VAR-009 | Pass |  |  |
| TC-058 | VAR-010 | Pass |  |  |
| TC-059 | VAR-011 | Pass |  |  |
| TC-060 | VAR-012 | Pass |  |  |
| TC-061 | SUP-001 | Pass |  |  |
| TC-062 | SUP-002 | Pass |  |  |
| TC-063 | SUP-003 | Pass |  |  |
| TC-064 | SUP-004 | Pass |  |  |
| TC-065 | SUP-005 | Pass |  |  |
| TC-066 | SUP-006 | Pass |  |  |
| TC-067 | SUP-007 | Pass |  |  |
| TC-068 | SUP-008 | Pass |  |  |
| TC-069 | SUP-009 | Pass |  |  |
| TC-070 | PO-001 | Pass |  |  |
| TC-071 | PO-002 | Pass |  |  |
| TC-072 | PO-003 | Pass |  |  |
| TC-073 | PO-004 | Pass |  |  |
| TC-074 | PO-005 | Pass |  |  |
| TC-075 | PO-006 | Pass |  |  |
| TC-076 | PO-007 | Pass |  |  |
| TC-077 | PO-008 | Pass |  |  |
| TC-078 | PO-009 | Pass |  |  |
| TC-079 | PO-010 | Pass |  |  |
| TC-080 | PO-011 | Pass |  |  |
| TC-081 | PO-012 | Pass |  |  |
| TC-082 | PO-013 | Pass |  |  |
| TC-083 | PO-014 | Pass |  |  |
| TC-084 | PO-015 | Pass |  |  |
| TC-085 | PO-016 | Pass |  |  |
| TC-086 | PO-017 | Pass |  |  |
| TC-087 | RCV-001 | Pass |  |  |
| TC-088 | RCV-002 | Pass |  |  |
| TC-089 | RCV-003 | Pass |  |  |
| TC-090 | RCV-004 | Pass |  |  |
| TC-091 | RCV-005 | Pass |  |  |
| TC-092 | RCV-006 | Pass |  |  |
| TC-093 | RCV-007 | Pass |  |  |
| TC-094 | RCV-008 | Pass |  |  |
| TC-095 | RCV-009 | Pass |  |  |
| TC-096 | RCV-010 | Pass |  |  |
| TC-097 | RCV-011 | Pass |  |  |
| TC-098 | RCV-012 | Pass |  |  |
| TC-099 | RCV-013 | Pass |  |  |
| TC-100 | RCV-014 | Pass |  |  |
| TC-101 | RCV-015 | Pass |  |  |
| TC-102 | RCV-016 | Pass |  |  |
| TC-103 | RCV-017 | Fail | Error: detail tidak memuat nomor PO \| expect(received).toEqual(expected) // deep equality \| - Expected  - 1 \| + Received  + 3 \| - Array [] \| + Array [ | `docs/evidence/test-1/artifacts/07-stock-in-TC-103-RCV-017-a7c80-arian-dan-detail-penerimaan/test-failed-1.png`<br>`docs/evidence/test-1/artifacts/07-stock-in-TC-103-RCV-017-a7c80-arian-dan-detail-penerimaan/trace.zip` |
| TC-104 | SAL-001 | Pass |  |  |
| TC-105 | SAL-002 | Pass |  |  |
| TC-106 | SAL-003 | Pass |  |  |
| TC-107 | SAL-004 | Pass |  |  |
| TC-108 | SAL-005 | Pass |  |  |
| TC-109 | SAL-006 | Pass |  |  |
| TC-110 | SAL-007 | Pass |  |  |
| TC-111 | SAL-008 | Pass |  |  |
| TC-112 | SAL-009 | Pass |  |  |
| TC-113 | SAL-010 | Pass |  |  |
| TC-114 | SAL-011 | Pass |  |  |
| TC-115 | SAL-012 | Pass |  |  |
| TC-116 | SAL-013 | Pass |  |  |
| TC-117 | SAL-014 | Pass |  |  |
| TC-118 | SAL-015 | Fail | Error: pesan penolakan tampil di halaman \| expect(received).toContain(expected) // indexOf \| Expected substring: "Transaksi ini sudah dibatalkan." \| Received string:    "Detail Riwayat Penjualan { if ( false ) { openSubmenus['Dashboard'] = true; } if ( false ) { openSubmenus['Stok'] = true; } })( | `docs/evidence/test-1/artifacts/08-sales-TC-118-SAL-015-Tr-824d4-tidak-dapat-dibatalkan-lagi/trace.zip` |
| TC-119 | SAL-016 | Pass |  |  |
| TC-120 | SAL-017 | Pass |  |  |
| TC-121 | OPN-001 | Pass |  |  |
| TC-122 | OPN-002 | Pass |  |  |
| TC-123 | OPN-003 | Pass |  |  |
| TC-124 | OPN-004 | Pass |  |  |
| TC-125 | OPN-005 | Pass |  |  |
| TC-126 | OPN-006 | Pass | validasi antarmuka: Tombol finish dinonaktifkan oleh antarmuka; formulir dikirim langsung agar validasi server teruji. |  |
| TC-127 | OPN-007 | Pass | validasi antarmuka: Tombol finish dinonaktifkan oleh antarmuka; formulir dikirim langsung agar validasi server teruji. |  |
| TC-128 | OPN-008 | Pass |  |  |
| TC-129 | OPN-009 | Pass |  |  |
| TC-130 | OPN-010 | Pass |  |  |
| TC-131 | OPN-011 | Pass |  |  |
| TC-132 | STK-001 | Pass | DB: tersedia=14, menipis=22, habis=39 |  |
| TC-133 | STK-002 | Pass |  |  |
| TC-134 | STK-003 | Pass |  |  |
| TC-135 | STK-004 | Pass |  |  |
| TC-136 | STK-005 | Pass | hitungan: semua=4, masuk=2, keluar=1, penyesuaian=1 |  |
| TC-137 | STK-006 | Pass |  |  |
| TC-138 | STK-007 | Pass |  |  |
| TC-139 | ROP-001 | Pass |  |  |
| TC-140 | ROP-002 | Pass |  |  |
| TC-141 | ROP-003 | Pass |  |  |
| TC-142 | ROP-004 | Fail | Error: pesan server untuk -1 tampil \| expect(received).toContain(expected) // indexOf \| Expected substring: "Reorder point tidak boleh kurang dari 0." \| Received string:    "Pengaturan Reorder Point { if ( false ) { openSubmenus['Dashboard'] = true; } if ( false ) { openSubmenus['Stok'] = true; } | `docs/evidence/test-1/artifacts/11-stock-reorder-TC-142-RO-8bfcc-egatif-atau-pecahan-ditolak/trace.zip` |
| TC-143 | ROP-005 | Fail | Error: pesan server untuk 1.000.001 tampil \| expect(received).toContain(expected) // indexOf \| Expected substring: "Reorder point terlalu besar." \| Received string:    "Pengaturan Reorder Point { if ( false ) { openSubmenus['Dashboard'] = true; } if ( false ) { openSubmenus['Stok'] = true; } })() | `docs/evidence/test-1/artifacts/11-stock-reorder-TC-143-RO-92815--diterima-1-000-001-ditolak/trace.zip` |
| TC-144 | ROP-006 | Pass |  |  |
| TC-145 | ROP-007 | Pass |  |  |
| TC-146 | NTF-001 | Pass |  |  |
| TC-147 | NTF-002 | Pass | penerima: admin@test.com, gudang@test.com, ratelimit@test.com, korban@test.com, tc014@test.com, tc016@test.com, pembelian@test.com |  |
| TC-148 | NTF-003 | Pass | penerima: admin@test.com, pembelian@test.com |  |
| TC-149 | NTF-004 | Pass |  |  |
| TC-150 | NTF-005 | Pass |  |  |
| TC-151 | RNM-001 | Pass |  |  |
| TC-152 | RNM-002 | Pass |  |  |
| TC-153 | RNM-003 | Pass |  |  |
| TC-154 | RNM-004 | Pass |  |  |
| TC-155 | RNM-005 | Pass |  |  |
| TC-156 | RNM-006 | Pass |  |  |
| TC-157 | RNM-007 | Pass |  |  |
| TC-158 | MRG-001 | Pass |  |  |
| TC-159 | MRG-002 | Pass |  |  |
| TC-160 | MRG-003 | Pass |  |  |
| TC-161 | MRG-004 | Pass |  |  |
| TC-162 | MRG-005 | Pass |  |  |
| TC-163 | MRG-006 | Pass | validasi antarmuka: Tombol "Gabungkan Varian" dinonaktifkan antarmuka; formulir dikirim langsung agar validasi server teruji. |  |
| TC-164 | MRG-007 | Pass |  |  |
| TC-165 | MRG-008 | Pass |  |  |
| TC-166 | MRG-009 | Pass |  |  |
| TC-167 | MRG-010 | Fail | Error: Fitur tidak tersedia: Staff Gudang tidak memiliki aksi pengajuan penggabungan (GAP-02, FR-06). \| expect(received).toBeGreaterThan(expected) \| Expected: > 0 \| Received:   0 \|   293 \|     const merge = await page.request.get(`/products/${product.id}/variants/merge`, { failOnStatusCode: fal | `docs/evidence/test-1/artifacts/10-rename-merge-TC-167-MRG-bce94-an-Admin-menyetujui-GAP-02-/test-failed-1.png`<br>`docs/evidence/test-1/artifacts/10-rename-merge-TC-167-MRG-bce94-an-Admin-menyetujui-GAP-02-/trace.zip` |
| TC-168 | ACC-001 | Pass |  |  |
| TC-169 | ACC-002 | Pass |  |  |
| TC-170 | ACC-003 | Pass |  |  |
| TC-171 | ACC-004 | Pass |  |  |
| TC-172 | ACC-005 | Pass |  |  |
| TC-173 | ACC-006 | Pass |  |  |
| TC-174 | ACC-007 | Pass |  |  |
| TC-175 | ACC-008 | Pass |  |  |
| TC-176 | ACC-009 | Pass |  |  |
| TC-177 | ACC-010 | Pass |  |  |
| TC-178 | ACC-011 | Pass |  |  |
| TC-179 | ACC-012 | Pass |  |  |
| TC-180 | ACC-013 | Pass |  |  |
| TC-181 | DSH-001 | Pass | nilai DB: {"total produk aktif":81,"total stok":240,"menipis":23,"habis":45,"item tergabung":6,"operasi merge":6,"total PO":20} |  |
| TC-182 | DSH-002 | Pass |  |  |
| TC-183 | DSH-003 | Pass |  |  |
| TC-184 | DSH-004 | Pass | waktu muat (ms): 1068, 482, 479 |  |
| TC-185 | PDF-001 | Pass | catatan: Transaksi hari ini: 17 (PDF membatasi detail 50 baris). | `docs/evidence/test-1/artifacts/15-pdf-TC-185-PDF-001-PDF--397c1-san-hanya-transaksi-selesai/attachments/TC-185-laporan-penjualan-pdf-e2bb3a658b3d2acca68d6ff9ab29ec32fe8e16e8.pdf` |
| TC-186 | PDF-002 | Pass |  | `docs/evidence/test-1/artifacts/15-pdf-TC-186-PDF-002-PDF-riwayat-stok-terfilter-jenis-masuk/attachments/TC-186-riwayat-stok-pdf-9564c51393739bb360a3412433e98dfb05e36851.pdf` |
| TC-187 | PDF-003 | Pass |  | `docs/evidence/test-1/artifacts/15-pdf-TC-187-PDF-003-PDF--14d8b-n-aktif-dan-yang-dibatalkan/attachments/TC-187-penerimaan-aktif-pdf-6a0f69884488c320912fd19d5d01f15ff2742b87.pdf`<br>`docs/evidence/test-1/artifacts/15-pdf-TC-187-PDF-003-PDF--14d8b-n-aktif-dan-yang-dibatalkan/attachments/TC-187-penerimaan-batal-pdf-e8c08de5655de5a1552293f619253985d3e48abf.pdf` |
| TC-188 | PDF-004 | Pass |  | `docs/evidence/test-1/artifacts/15-pdf-TC-188-PDF-004-PDF-opname-selesai/attachments/TC-188-opname-pdf-6c0aa68558102317dcf1b5e67b329413b2367b9b.pdf` |
| TC-189 | PDF-005 | Pass |  |  |
| TC-190 | PDF-006 | Pass |  | `docs/evidence/test-1/artifacts/15-pdf-TC-190-PDF-006-PDF--c6575--penerimaan-yang-dibatalkan/attachments/TC-190-po-aktif-pdf-f9c038c2ef8966699d15dc9933810cfe57823ba9.pdf`<br>`docs/evidence/test-1/artifacts/15-pdf-TC-190-PDF-006-PDF--c6575--penerimaan-yang-dibatalkan/attachments/TC-190-po-void-pdf-f1639b97ef8f4b001b794e012ba9f28e61e920e2.pdf` |
| TC-191 | PRF-001 | Pass |  |  |
| TC-192 | PRF-002 | Pass |  |  |
| TC-193 | PRF-003 | Pass |  |  |
| TC-194 | LOC-001 | Pass | hasil: {"en":{"lang":"en","dir":"ltr"},"de":{"lang":"de","dir":"ltr"},"ar":{"lang":"ar","dir":"rtl"}} |  |
| TC-195 | LOC-002 | Pass |  |  |
| TC-196 | TPL-001 | Fail | Error: route template masih 200: penjualan /calendar, penjualan /form-elements, penjualan /basic-tables, penjualan /blank, penjualan /error-404, penjualan /line-chart, penjualan /bar-chart, penjualan /alerts, penjualan /avatars, penjualan /badge, penjualan /buttons, penjualan /image, penjualan /vide | `docs/evidence/test-1/artifacts/16-misc-TC-196-TPL-001-13--c8f9e--bawaan-tidak-dapat-diakses/trace.zip` |
| TC-197 | INT-001 | Pass |  |  |
| TC-198 | INT-002 | Pass |  |  |
| TC-199 | INT-003 | Pass | cakupan: 103 varian diperiksa |  |
| TC-200 | CON-001 | Pass | status HTTP paralel: 302, 302 |  |
| TC-201 | CON-002 | Pass | status HTTP paralel: 500, 302 |  |
| TC-202 | CON-003 | Pass | status HTTP paralel: 302, 302 |  |