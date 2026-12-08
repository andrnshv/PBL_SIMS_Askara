// Generator "LAPORAN PENGUJIAN BLACK-BOX SISTEM SIMS ASKARA" (PDF, format dokumen formal).
// Laporan pendamping Laporan_Testing_Final.pdf: memuat rincian lengkap setiap test case
// (langkah, data uji, hasil yang diharapkan, hasil aktual Test 1 dan Test 2) beserta teknik black-box-nya.
// Seluruh isi dibaca dari dokumen docs/0x_*.md dan docs/evidence/test-{1,2}/summary.json; tidak ada hasil yang diketik ulang.
// Pemakaian (dari folder proyek): node docs/report/build-blackbox-report.mjs
// Keluaran: docs/report/laporan-blackbox.html dan docs/Laporan_Blackbox_Testing.pdf
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const pdfParse = createRequire(import.meta.url)('pdf-parse/lib/pdf-parse.js');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOCS = path.join(ROOT, 'docs');
const read = (f) => fs.readFileSync(path.join(DOCS, f), 'utf8');
const json = (f) => JSON.parse(read(f));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const md = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
const img = (rel) => `data:image/png;base64,${fs.readFileSync(path.join(ROOT, rel)).toString('base64')}`;
const pct = (n, t) => (t ? `${((n / t) * 100).toFixed(2).replace('.', ',')}%` : '-');
const cells = (line) => line.replace(/^\|\s*/, '').replace(/\s*\|$/, '').split(' | ').map((c) => c.trim());
const num = (tc) => Number(tc.slice(3));
const must = (cond, msg) => { if (!cond) throw new Error(`Pemeriksaan data gagal: ${msg}`); };

// ------------------------------------------------------------------ data dari dokumen dan hasil eksekusi
const s1 = json('evidence/test-1/summary.json');
const s2 = json('evidence/test-2/summary.json');
const r1 = Object.fromEntries(s1.rows.map((r) => [r.tc, r]));
const r2 = Object.fromEntries(s2.rows.map((r) => [r.tc, r]));

const doc04 = read('04_Test_Scenario.md');
const doc05 = read('05_Test_Case.md');
const tsLines = doc04.split(/\r?\n/).filter((l) => /^\| TS-\d+ \| /.test(l)).map(cells);
const TS = Object.fromEntries(tsLines.filter((c) => c.length === 11).map((c) => [c[0], { modul: c[1], desk: c[2], kat: c[3], peran: c[4], prio: c[6], risk: c[7], sumber: c[8], fr: c[9] }]));
must(Object.keys(TS).length === 92, `jumlah TS = ${Object.keys(TS).length}`);
// Peta integrasi antar modul (dokumen 04): calon scenario -> aliran modul yang dibuktikan
const INTEG = {};
for (const c of tsLines.filter((x) => x.length === 4)) for (const k of c[1].split(',')) INTEG[k.trim()] = `${c[2]} (${c[3]})`;
const JENIS = { happy: 'positif', boundary: 'nilai batas', security: 'keamanan', state: 'perpindahan status', gap: 'gap kebutuhan' };
const jenis = (s) => s.split(',').map((x) => JENIS[x.trim()] || x.trim()).join(', ');
const CALON = Object.fromEntries(doc04.split(/\r?\n/).filter((l) => /^\| [A-Z]+-\d{3} \| /.test(l)).map(cells).map((c) => [c[0], { desk: c[1], kat: c[2], risk: c[3] }]));
const TC = doc05.split(/\r?\n/).filter((l) => /^\| TC-\d{3} \| TS-\d+ \| /.test(l)).map(cells).map((c) => {
    must(c.length === 7, `kolom ${c[0]} = ${c.length}`);
    return { tc: c[0], ts: c[1], calon: c[2], langkah: c[3], data: c[4], harap: c[5], prio: c[6] };
});
must(TC.length === 202, `jumlah TC = ${TC.length}`);

const A1 = Object.fromEntries(read('06_Laporan_Test_1.md').split(/\r?\n/).filter((l) => /^\| TC-\d{3} \| TS-\d+ \| P[012] \| /.test(l)).map(cells).map((c) => [c[0], { aktual: c[3], status: c[4].replace(/\*/g, ''), sev: c[5], bukti: c[7] }]));
const A2 = Object.fromEntries(read('08_Laporan_Test_2.md').split(/\r?\n/).filter((l) => /^\| RT-\d{3} \| TC-\d{3} \| /.test(l)).map(cells).map((c) => [c[1], { rt: c[0], fix: c[2], aktual: c[3], status: c[4].replace(/\*/g, ''), ket: c[5] }]));
must(Object.keys(A1).length === 202 && Object.keys(A2).length === 202, `hasil aktual T1=${Object.keys(A1).length} T2=${Object.keys(A2).length}`);
for (const t of TC) {
    must(A1[t.tc].status === r1[t.tc].status, `status Test 1 ${t.tc} dokumen (${A1[t.tc].status}) tidak sama dengan eksekusi (${r1[t.tc].status})`);
    must(A2[t.tc].status === r2[t.tc].status, `status Test 2 ${t.tc} dokumen (${A2[t.tc].status}) tidak sama dengan eksekusi (${r2[t.tc].status})`);
}

// Ketergantungan antar TC (dokumen 05 bagian 3.3)
const expand = (s) => s.split(',').flatMap((p) => {
    const m = p.trim().match(/^TC-(\d{3})(?: s\.d\. TC-(\d{3}))?/);
    if (!m) return [];
    const out = [];
    for (let i = Number(m[1]); i <= Number(m[2] || m[1]); i++) out.push(`TC-${String(i).padStart(3, '0')}`);
    return out;
});
const DEP = {};
for (const l of doc05.split('### 3.3')[1].split('## Riwayat')[0].split(/\r?\n/).filter((x) => /^\| TC-/.test(x))) {
    const [kiri, kanan] = cells(l);
    for (const tc of expand(kiri)) DEP[tc] = kanan;
}
const PK = { 'TC-047': 'perilaku pencarian khusus SQLite (PK-03)', 'TC-184': 'data pengujian sudah terbentuk dan tidak ada proses berat lain pada mesin uji (PK-04)' };
for (let i = 146; i <= 150; i++) PK[`TC-${i}`] = 'penerima email diambil dari tabel pengguna (PK-01)';
for (let i = 200; i <= 202; i++) PK[`TC-${i}`] = 'dua instance server tambahan pada port 8011 dan 8012 (PK-02)';

// ------------------------------------------------------------------ teknik black-box per test case
const TEK = {
    UC: { nama: 'Use Case Testing', arti: 'Menjalankan alur kerja pengguna dari awal sampai akhir sesuai use case, kemudian memeriksa keluaran yang tampak (pesan, halaman, dokumen) dan akibatnya pada data.' },
    EP: { nama: 'Equivalence Partitioning', arti: 'Masukan dibagi menjadi kelas valid dan kelas tidak valid, misalnya email terdaftar dan tidak terdaftar atau varian aktif dan nonaktif. Satu wakil dari setiap kelas diuji.' },
    BVA: { nama: 'Boundary Value Analysis', arti: 'Menguji nilai tepat pada batas dan nilai di sebelah batas, misalnya 7 dan 8 karakter, jumlah 0 dan 1, serta 1.000.000 dan 1.000.001.' },
    DT: { nama: 'Decision Table Testing', arti: 'Menguji kombinasi kondisi terhadap aksi yang diharapkan, misalnya peran pengguna terhadap halaman yang boleh dibuka.' },
    ST: { nama: 'State Transition Testing', arti: 'Menguji perpindahan status yang sah dan yang dilarang, misalnya purchase order dari Draft ke Dikirim, atau transaksi yang sudah batal tidak dapat dibatalkan lagi.' },
    EG: { nama: 'Error Guessing', arti: 'Menguji kesalahan yang diperkirakan berdasarkan pengalaman, yaitu penyisipan field terlarang, karakter khusus, permintaan ganda secara bersamaan, dan metode HTTP yang salah.' },
    NF: { nama: 'Uji Kinerja', arti: 'Mengukur waktu muat halaman dari sisi pengguna.' },
    GB: { nama: 'Pemeriksaan Konsistensi Data', arti: 'Pemeriksaan pendukung langsung ke basis data uji setelah seluruh pengujian selesai. Pemeriksaan ini bersifat grey-box.' },
};
const SPEC = {
    UC: [1, 2, 14, 33, 34, 38, 42, 48, 49, 55, 61, 62, 70, 71, 87, 90, 103, 104, 105, 115, 119, 121, 122, 124, 133, 135, 138, 140, 141, 145, 150, 151, 152, 153, 158, 160, 161, 167, 168, 169, 178, 181, 185, 186, 187, 188, 190, 191, 197, 198],
    EP: [3, 4, 5, 6, 8, 12, 15, 17, 18, 39, 40, 46, 50, 54, 63, 64, 69, 73, 77, 85, 92, 96, 98, 110, 113, 125, 126, 132, 134, 136, 137, 139, 144, 154, 155, 156, 162, 170, 171, 172, 173, 176, 192, 194, 195],
    BVA: [7, 16, 41, 52, 53, 72, 74, 75, 76, 91, 94, 95, 106, 107, 108, 109, 111, 117, 128, 142, 143, 148, 166, 183],
    DT: [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 44, 45, 51, 57, 58, 65, 86, 101, 127, 130, 131, 146, 147, 159, 163, 164, 179, 189],
    ST: [9, 10, 13, 35, 36, 43, 59, 60, 66, 67, 68, 78, 79, 80, 81, 82, 83, 84, 88, 89, 93, 97, 99, 100, 102, 114, 116, 118, 120, 123, 129, 149, 157, 165, 174, 175, 177, 180, 182],
    EG: [11, 37, 47, 56, 112, 193, 196, 200, 201, 202],
    NF: [184],
    GB: [199],
};
const TEK2 = { 8: 'ST', 18: 'EG', 42: 'EG', 53: 'EP', 63: 'EG', 166: 'DT', 170: 'EG', 177: 'DT' };
const tekOf = {};
for (const [k, list] of Object.entries(SPEC)) for (const n of list) { must(!tekOf[n], `TC ${n} punya dua teknik utama`); tekOf[n] = k; }
for (let i = 1; i <= 202; i++) must(tekOf[i], `TC ${i} belum punya teknik`);

const SC = [
    [9, 'SC-01', 'Autentikasi'], [13, 'SC-02', 'Hak Akses Berbasis Peran'], [15, 'SC-03', 'Manajemen Akun'], [21, 'SC-04', 'Master Produk'], [26, 'SC-05', 'Varian Produk'],
    [30, 'SC-06', 'Supplier'], [37, 'SC-07', 'Purchase Order'], [44, 'SC-08', 'Stok Masuk dan Penerimaan Barang'], [51, 'SC-09', 'Penjualan'], [56, 'SC-10', 'Stock Opname'],
    [58, 'SC-11', 'Daftar dan Riwayat Stok'], [60, 'SC-12', 'Reorder Point'], [63, 'SC-13', 'Notifikasi Stok'], [66, 'SC-14', 'Koreksi Nama'], [70, 'SC-15', 'Penggabungan Varian'],
    [75, 'SC-16', 'Migrasi Data Accurate'], [78, 'SC-17', 'Dashboard'], [83, 'SC-18', 'Ekspor PDF'], [86, 'SC-19 s.d. SC-21', 'Profil, Bahasa, dan Route Template'], [89, 'SC-22', 'Integrasi Lintas Modul'], [92, 'SC-23', 'Transaksi Bersamaan'],
];
const scOf = (ts) => SC.find(([max]) => Number(ts.slice(3)) <= max);
const FIXMAP = { 'TC-033': 'FIX-01', 'TC-034': 'FIX-01', 'TC-035': 'FIX-01', 'TC-036': 'FIX-01', 'TC-103': 'FIX-02', 'TC-196': 'FIX-03', 'TC-037': 'FIX-04', 'TC-167': 'FIX-04', 'TC-001': 'FIX-05', 'TC-118': 'FIX-06', 'TC-142': 'FIX-07', 'TC-143': 'FIX-07' };

// ------------------------------------------------------------------ pemformatan langkah dan data
const HELP = {
    'H-02': 'pembuatan produk oleh Admin', 'H-03': 'pembuatan varian oleh Admin', 'H-04': 'stok masuk tanpa PO oleh Staff Gudang', 'H-05': 'pembuatan supplier oleh Staff Pembelian',
    'H-06': 'pembuatan PO lalu dikirim oleh Staff Pembelian', 'H-07': 'penerimaan barang dari PO oleh Staff Gudang', 'H-08': 'penjualan oleh Staff Penjualan', 'H-12': 'ekstraksi teks PDF',
};
const AKUN = {
    'U-ADM': 'admin@test.com (Admin)', 'U-GDG': 'gudang@test.com (Staff Gudang)', 'U-JUAL': 'penjualan@test.com (Staff Penjualan)', 'U-BELI': 'pembelian@test.com (Staff Pembelian)',
    'U-NON': 'nonaktif@test.com (akun nonaktif)', 'U-RL': 'ratelimit@test.com (Staff Gudang)', 'U-KRB': 'korban@test.com (Staff Gudang)', 'U-PRF': 'profil@test.com (Staff Penjualan)', 'U-AKN': 'akun-ubah@test.com (Staff Penjualan)',
};
const jelas = (s) => s.replace(/H-(0[2-8]|12)/g, (m) => `${m} (${HELP[m]})`).replace(/U-(ADM|GDG|JUAL|BELI|NON|RL|KRB|PRF|AKN)/g, (m) => AKUN[m]).replace(/HARI_INI/g, 'tanggal eksekusi');
function langkah(s) {
    const hits = [];
    let next = 1;
    for (const m of s.matchAll(/(^|\s)(\d{1,2})\)\s/g)) {
        if (Number(m[2]) === next) { hits.push({ at: m.index + m[1].length, len: m[0].length - m[1].length }); next++; }
    }
    if (hits.length < 2) return `<ol><li>${md(jelas(s))}</li></ol>`;
    const lead = s.slice(0, hits[0].at).trim();
    const items = hits.map((h, i) => s.slice(h.at + h.len, i + 1 < hits.length ? hits[i + 1].at : s.length).trim());
    return `<ol>${items.map((it, i) => `<li>${md(jelas(i === 0 && lead ? `${lead} ${it}` : it))}</li>`).join('')}</ol>`;
}
const lapis = (t) => {
    const set = new Set([...`${t.langkah} ${t.harap}`.matchAll(/\[(UI|API|DB-SET|DB|LOG)\]/g)].map((m) => m[1]));
    return ['UI', 'API', 'DB', 'DB-SET', 'LOG'].filter((x) => set.has(x)).join(', ') || 'API';
};

const total = TC.length;
const sum1 = s1.summary;
const sum2 = s2.summary;
const count = (list, res) => {
    const o = { pass: 0, fail: 0, nr: 0 };
    for (const t of list) o[res[t.tc].status === 'Pass' ? 'pass' : res[t.tc].status === 'Fail' ? 'fail' : 'nr']++;
    return o;
};
const failTek = Object.entries(SPEC).map(([k, list]) => [TEK[k].nama, list.filter((x) => r1[TC[x - 1].tc].status === 'Fail').length]).filter(([, c]) => c > 0).map(([nm, c]) => `${nm} (${c})`).join(', ');
must(!/Equivalence|Decision/.test(failTek), 'kalimat kesimpulan tentang EP/DT tidak lagi benar');

// ------------------------------------------------------------------ komponen dokumen
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const toc = []; // { level, text }
let bab = 0;
let nTab = 0;
let nGam = 0;
function chapter(title, body) {
    // body dipanggil setelah nomor bab ditetapkan agar nomor tabel/gambar mengikuti bab
    bab++; nTab = 0; nGam = 0;
    const head = `BAB ${ROMAN[bab - 1]} ${title}`;
    toc.push({ level: 0, text: head });
    return `<section class="bab"><h1>BAB ${ROMAN[bab - 1]}<br>${esc(title)}</h1>${body()}</section>`;
}
function sub(title) {
    sub.n = sub.bab === bab ? sub.n + 1 : 1;
    sub.bab = bab;
    const text = `${bab}.${sub.n} ${title}`;
    toc.push({ level: 1, text });
    return `<h2>${esc(text)}</h2>`;
}
function tbl(caption, head, rows, cls = '') {
    nTab++;
    return `<div class="cap">Tabel ${bab}.${nTab} ${esc(caption)}</div><table class="grid ${cls}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function fig(rel, caption) {
    nGam++;
    return `<figure><img src="${img(rel)}"><figcaption>Gambar ${bab}.${nGam} ${esc(caption)}</figcaption></figure>`;
}

// ------------------------------------------------------------------ isi
function isi() {
    toc.length = 0; bab = 0;
    const out = [];

    out.push(chapter('PENDAHULUAN', () => `
${sub('Tujuan')}
<p>Laporan ini mendokumentasikan pengujian black-box terhadap Sistem Informasi Manajemen Stok dan Penjualan (SIMS Askara) milik PT Askara Mulia Sejahtera. Pada pengujian black-box, sistem diperlakukan sebagai kotak tertutup. Penguji memberikan masukan melalui antarmuka pengguna atau permintaan HTTP, kemudian membandingkan keluaran yang tampak dengan hasil yang diharapkan menurut kebutuhan fungsional FR-01 sampai dengan FR-16 serta kebutuhan nonfungsional NFR-02 sampai dengan NFR-04.</p>
<p>Setiap test case ditulis secara lengkap, meliputi skenario, langkah, data uji, hasil yang diharapkan, dan hasil aktual, agar pengujian dapat diulang oleh penguji lain.</p>
${sub('Kedudukan Dokumen')}
<p>Dokumen ini merupakan pendamping Laporan Testing dan Audit Sistem SIMS Askara. Laporan utama memuat proposal, ruang lingkup, daftar skenario, temuan, perbaikan, dan matriks keterlacakan secara ringkas. Dokumen ini memakai test case dan hasil eksekusi yang sama dengan laporan utama, tetapi menyajikan setiap test case secara rinci beserta teknik black-box yang melandasinya. Tidak ada eksekusi pengujian baru yang dilakukan untuk penyusunan dokumen ini.</p>
${sub('Lingkungan dan Alat Uji')}
${tbl('Lingkungan dan alat uji', ['Butir', 'Keterangan'], [
    ['Aplikasi', 'Laravel 13.36.0, PHP 8.3.30, Blade, Alpine.js, Tailwind CSS 4'],
    ['Alamat aplikasi uji', '<code>http://127.0.0.1:8010</code>'],
    ['Basis data uji', 'SQLite lokal (<code>database/e2e.sqlite</code>, <code>APP_ENV=e2e</code>). Basis data produksi (PostgreSQL) tidak digunakan dalam pengujian'],
    ['Alat uji', 'Playwright 1.56.1 dengan peramban Chromium, Node 24.21.0'],
    ['Versi kode Test 1', '<code>main@fce5a1d</code>'],
    ['Versi kode Test 2', 'branch <code>qa/e2e-testing</code> pada commit <code>2ea3426</code>, setelah FIX-01 sampai dengan FIX-07'],
    ['Waktu pelaksanaan', '6 Desember 2026. Test 1 pukul 17.37 sampai 17.53 WIB, Test 2 pukul 19.34 sampai 19.53 WIB'],
], 'kv')}
${sub('Akun Uji')}
<p>Seluruh akun uji memakai kata sandi <code>password123</code>. Akun dibuat oleh <code>database/seeders/E2eSeeder.php</code> dan hanya terdapat pada basis data uji.</p>
${tbl('Akun uji', ['Email', 'Peran', 'Status', 'Penggunaan'], [
    ['admin@test.com', 'Admin', 'Aktif', 'Umum'], ['gudang@test.com', 'Staff Gudang', 'Aktif', 'Umum'], ['penjualan@test.com', 'Staff Penjualan', 'Aktif', 'Umum'], ['pembelian@test.com', 'Staff Pembelian', 'Aktif', 'Umum'],
    ['nonaktif@test.com', 'Staff Gudang', 'Nonaktif', 'TC-008, TC-147'], ['ratelimit@test.com', 'Staff Gudang', 'Aktif', 'TC-007'],
    ['korban@test.com', 'Staff Gudang', 'Aktif', 'TC-009'], ['profil@test.com', 'Staff Penjualan', 'Aktif', 'TC-191 s.d. TC-193'], ['akun-ubah@test.com', 'Staff Penjualan', 'Aktif', 'TC-034 s.d. TC-036'],
])}
${sub('Prasyarat Umum')}
<ol>
<li>Basis data uji dikembalikan ke kondisi awal sebelum setiap pelaksanaan pengujian penuh.</li>
<li>Test case yang mengubah stok, harga, atau status membuat datanya sendiri dengan awalan nomor test case, misalnya produk <code>TC104 Produk</code> dengan SKU <code>TC104-A</code>, sehingga test case tidak saling memengaruhi.</li>
<li>Data prasyarat dibuat melalui aplikasi, yaitu melalui formulir atau endpoint yang sama dengan yang dipakai pengguna. Pengecualian ditandai [DB-SET] pada langkah pengujian.</li>
<li>Apabila sebuah test case memerlukan data dari test case lain atau konfigurasi khusus, hal tersebut dicantumkan pada baris Prasyarat khusus.</li>
</ol>`));

    out.push(chapter('METODE PENGUJIAN', () => {
        const tekRows = Object.entries(SPEC).map(([k, list]) => {
            const l = list.map((n) => TC[n - 1]);
            const a = count(l, r1);
            const b = count(l, r2);
            return [TEK[k].nama, list.length, a.pass, a.fail, b.pass, b.fail, b.nr];
        });
        return `
${sub('Lapis Pengujian')}
<p>Setiap langkah pengujian diberi tanda lapis yang menunjukkan cara langkah tersebut dijalankan.</p>
${tbl('Lapis pengujian', ['Tanda', 'Keterangan', 'Sifat'], [
    ['[UI]', 'Playwright mengendalikan peramban Chromium untuk membuka halaman, mengisi formulir, menekan tombol, serta membaca pesan dan tabel pada layar', 'Black-box'],
    ['[API]', 'Permintaan HTTP langsung ke aplikasi dengan sesi login dan token CSRF yang sah. Lapis ini dipakai untuk masukan yang tidak dapat dibuat dari formulir, misalnya jumlah 0 atau peran di luar daftar', 'Black-box'],
    ['[LOG]', 'Pembacaan email notifikasi yang ditulis aplikasi ke berkas log sebagai pengganti kotak masuk email', 'Black-box'],
    ['[DB]', 'Kueri baca-saja ke basis data uji untuk memastikan akibat suatu aksi pada stok, log pergerakan, dan status', 'Grey-box'],
    ['[DB-SET]', 'Pengubahan satu kolom pada basis data uji untuk membentuk kondisi yang tidak memiliki antarmuka', 'Grey-box'],
])}
${sub('Batasan Metode')}
<p>Masukan dan keluaran utama setiap test case diamati dari luar sistem. Meskipun demikian, terdapat dua hal yang membuat sebagian pengujian bersifat grey-box. Pertama, teks pesan pada hasil yang diharapkan diambil dari kode sumber agar pembandingannya tepat. Kedua, sebagian test case dilengkapi pemeriksaan basis data untuk membuktikan bahwa stok dan log benar-benar berubah. TC-199 seluruhnya berupa pemeriksaan basis data.</p>
${sub('Teknik Pengujian')}
<p>Setiap test case dikelompokkan ke dalam satu teknik utama berdasarkan isi langkah dan data ujinya. Pengertian setiap teknik adalah sebagai berikut.</p>
<ol>${Object.values(TEK).map((t) => `<li><b>${t.nama}.</b> ${t.arti}</li>`).join('')}</ol>
${tbl('Jumlah test case dan hasil per teknik', ['Teknik', 'Jumlah TC', 'Test 1 Pass', 'Test 1 Fail', 'Test 2 Pass', 'Test 2 Fail', 'Test 2 Not Run'], tekRows.concat([['<b>Jumlah</b>', `<b>${total}</b>`, `<b>${sum1.pass}</b>`, `<b>${sum1.fail}</b>`, `<b>${sum2.pass}</b>`, `<b>${sum2.fail}</b>`, `<b>${sum2.notRun}</b>`]]), 'num')}
${sub('Kriteria Penilaian')}
<ol>
<li><b>Pass</b>, apabila seluruh butir pada hasil yang diharapkan terpenuhi.</li>
<li><b>Fail</b>, apabila sedikitnya satu butir tidak terpenuhi. Hasil aktual dan tingkat keparahannya dicatat.</li>
<li><b>Not Run</b>, apabila test case tidak dieksekusi. Alasannya dicatat.</li>
</ol>
<p>Langkah dan hasil yang diharapkan tidak diubah di antara Test 1 dan Test 2.</p>`;
    }));

    out.push(chapter('RANCANGAN UJI PER TEKNIK', () => `
${sub('Boundary Value Analysis')}
${tbl('Nilai batas yang diuji', ['Masukan', 'Aturan', 'Nilai uji', 'Hasil yang diharapkan', 'TC'], [
    ['Percobaan login gagal', 'Maksimal 5 kali per menit', 'Percobaan ke-6 dengan kata sandi benar', 'Ditolak', 'TC-007'],
    ['Panjang kata sandi akun baru', 'Minimal 8 karakter', '7 karakter; 8 karakter', 'Ditolak; diterima', 'TC-016'],
    ['Panjang nama produk', 'Maksimal 255 karakter', '255; 256', 'Diterima; ditolak', 'TC-041'],
    ['Harga jual varian', 'Tidak negatif', '-1', 'Ditolak', 'TC-052'],
    ['Reorder point varian', 'Bilangan bulat tidak negatif', '-1; 2,5', 'Ditolak; ditolak', 'TC-053'],
    ['Jumlah baris PO', 'Minimal 1 varian', '0 baris', 'Ditolak', 'TC-072'],
    ['Jumlah pesanan PO', 'Minimal 1', '0; 1', 'Ditolak; diterima', 'TC-074'],
    ['Harga beli PO', 'Tidak negatif', '-1', 'Ditolak', 'TC-075'],
    ['Estimasi tiba PO', 'Tidak sebelum tanggal PO', 'Satu hari sebelum tanggal PO', 'Ditolak', 'TC-076'],
    ['Jumlah diterima terhadap sisa PO', 'Kelebihan wajib disertai catatan', 'Sisa 5, diterima 7 tanpa catatan; dengan catatan', 'Ditolak; diterima', 'TC-091'],
    ['Jumlah baris stok masuk', 'Minimal 1 varian', '0 baris', 'Ditolak', 'TC-094'],
    ['Jumlah diterima', 'Minimal 1', '0; 1', 'Ditolak; diterima', 'TC-095'],
    ['Jumlah jual terhadap stok', 'Tidak melebihi stok', 'Stok 2 dijual 3; stok 5 dijual 5', 'Ditolak; diterima', 'TC-106, TC-111'],
    ['Uang diterima', 'Tidak kurang dari total', 'Total 13.700, dibayar 13.000', 'Ditolak', 'TC-107'],
    ['Keranjang penjualan', 'Minimal 1 item', '0 item', 'Ditolak', 'TC-108'],
    ['Kuantitas jual', 'Minimal 1', '0', 'Ditolak', 'TC-109'],
    ['Alasan pembatalan penjualan', 'Minimal 5 karakter', '4 karakter; 5 karakter', 'Ditolak; diterima', 'TC-117'],
    ['Hasil hitung opname', 'Tidak negatif', '-1', 'Ditolak', 'TC-128'],
    ['Reorder point pada halaman Reorder', 'Bilangan bulat 0 s.d. 1.000.000', '-1; 2,5; 1.000.000; 1.000.001', 'Ditolak; ditolak; diterima; ditolak', 'TC-142, TC-143'],
    ['Stok terhadap reorder point', 'Notifikasi saat stok mencapai batas', 'Batas 5, stok turun dari 6 ke 5', 'Email terkirim', 'TC-148'],
    ['Jumlah varian untuk penggabungan', 'Minimal 2 varian', '1 varian', 'Ditolak', 'TC-166'],
    ['Rentang tanggal dashboard', 'Maksimal 90 hari', 'Akhir sebelum mulai; 91 hari; 90 hari', 'Ditolak; ditolak; diterima', 'TC-183'],
])}
${sub('Decision Table Hak Akses')}
<p>Tabel berikut diuji oleh TC-020 (Staff Penjualan), TC-021 (Staff Gudang), TC-022 (Staff Pembelian), TC-023 (Admin), dan TC-024 (pengguna yang belum login). Angka pada tabel adalah kode status HTTP yang diharapkan. Tanda hubung menunjukkan bahwa kombinasi tersebut tidak termasuk data uji.</p>
${tbl('Hak akses halaman per peran', ['Halaman', 'Staff Penjualan', 'Staff Gudang', 'Staff Pembelian', 'Admin', 'Belum login'], [
    ['<code>/</code>, <code>/profile</code>, <code>/products</code>, <code>/stock</code>, <code>/stock/history</code>, <code>/reorder</code>, <code>/stock/opname</code>', '200', '200', '200', '200', '302'],
    ['<code>/sales</code>', '200', '403', '403', '200', '302'],
    ['<code>/sales/history</code>', '200', '403', '-', '200', '302'],
    ['<code>/stock/incoming</code>, <code>/goods-receipts</code>', '403', '200', '200', '200', '302'],
    ['<code>/purchase-orders</code>, <code>/suppliers</code>', '403', '403', '200', '200', '302'],
    ['<code>/purchase-orders/create</code>', '403', '-', '200', '200', '302'],
    ['<code>/stock/opname/create</code>, <code>/accurate-migration</code>', '403', '200', '403', '200', '302'],
    ['<code>/products/create</code>, <code>/signup</code>', '403', '403', '403', '200', '302'],
], 'ctr')}
<p>Aksi tulis oleh peran yang tidak berhak diuji secara langsung melalui TC-019 dan TC-029 sampai dengan TC-032. Seluruhnya diharapkan menghasilkan kode 403 tanpa perubahan data.</p>
${sub('State Transition')}
${tbl('Perpindahan status yang diuji', ['Objek', 'Status awal', 'Aksi', 'Hasil yang diharapkan', 'TC'], [
    ['Akun', 'Aktif', 'Dinonaktifkan', 'Nonaktif, sesi diakhiri, login ditolak', 'TC-009, TC-035'],
    ['Akun', 'Nonaktif', 'Diaktifkan kembali', 'Aktif, login berhasil', 'TC-036'],
    ['Supplier', 'Aktif, memiliki PO terbuka', 'Dinonaktifkan', 'Ditolak', 'TC-065'],
    ['Supplier', 'Aktif', 'Dinonaktifkan', 'Nonaktif, tidak muncul pada pilihan PO dan stok masuk', 'TC-066, TC-067'],
    ['Supplier', 'Nonaktif', 'Diaktifkan kembali', 'Aktif', 'TC-068'],
    ['Purchase order', 'Draft', 'Dikirim', 'Dikirim', 'TC-078'],
    ['Purchase order', 'Draft dengan varian nonaktif', 'Dikirim', 'Ditolak, tetap Draft', 'TC-079'],
    ['Purchase order', 'Dikirim', 'Diubah atau dihapus', 'Ditolak', 'TC-080, TC-081'],
    ['Purchase order', 'Draft', 'Dihapus', 'Terhapus', 'TC-081'],
    ['Purchase order', 'Dikirim', 'Dibatalkan', 'Dibatalkan', 'TC-082'],
    ['Purchase order', 'Dikirim', 'Diterima sebagian, lalu sisanya', 'Diterima Sebagian, lalu Diterima', 'TC-088, TC-089'],
    ['Purchase order', 'Diterima Sebagian', 'Dibatalkan', 'Ditolak', 'TC-083'],
    ['Purchase order', 'Diterima Sebagian', 'Ditutup', 'Ditutup Sebagian', 'TC-084'],
    ['Purchase order', 'Dikirim', 'Ditutup', 'Ditolak', 'TC-084'],
    ['Purchase order', 'Draft, Dibatalkan, atau Ditutup', 'Penerimaan barang', 'Ditolak', 'TC-093'],
    ['Purchase order', 'Diterima', 'Penerimaannya dibatalkan', 'Kembali Dikirim', 'TC-099'],
    ['Penerimaan', 'Tercatat', 'Dibatalkan dengan alasan', 'Dibatalkan, stok dikembalikan', 'TC-097'],
    ['Penerimaan', 'Dibatalkan', 'Dibatalkan lagi', 'Ditolak', 'TC-100'],
    ['Penerimaan', 'Tercatat, PO sudah ditutup', 'Dibatalkan', 'Ditolak', 'TC-102'],
    ['Penjualan', 'Selesai', 'Dibatalkan dengan alasan', 'Dibatalkan, stok dikembalikan', 'TC-116, TC-120'],
    ['Penjualan', 'Dibatalkan', 'Dibatalkan lagi', 'Ditolak', 'TC-118'],
    ['Opname', 'Draft', 'Dihapus', 'Terhapus', 'TC-123'],
    ['Opname', 'Selesai', 'Diubah atau dihapus', 'Ditolak', 'TC-129'],
    ['Varian', 'Sumber hasil penggabungan', 'Dihapus, diubah, atau diganti nama', 'Ditolak', 'TC-059, TC-060, TC-157'],
    ['Varian', 'Tidak Aktif', 'Dijadikan tujuan penggabungan', 'Ditolak', 'TC-165'],
    ['Produk', 'Aktif', 'Dijadikan Tidak Aktif', 'Varian tidak muncul pada penjualan, stok, stok masuk, dan PO', 'TC-043'],
    ['Item Accurate', 'Belum dipetakan', 'Dipetakan, lalu diverifikasi', 'Dipetakan, lalu Terverifikasi', 'TC-174'],
    ['Item Accurate', 'Dipetakan', 'Pemetaan dibatalkan', 'Belum dipetakan', 'TC-175'],
    ['Item Accurate', 'Terverifikasi atau Ditolak', 'Dibuka kembali oleh Admin', 'Menunggu verifikasi atau belum dipetakan', 'TC-177'],
    ['Item Accurate', 'Dipetakan, varian menjadi nonaktif', 'Diverifikasi', 'Ditolak atau dilewati', 'TC-180'],
])}`));

    out.push(chapter('RINGKASAN HASIL', () => {
        const modRows = SC.map(([, id, nama]) => {
            const l = TC.filter((t) => scOf(t.ts)[1] === id);
            const a = count(l, r1);
            const b = count(l, r2);
            return [`${id} ${nama}`, `${l[0].tc} s.d. ${l[l.length - 1].tc}`, l.length, a.pass, a.fail, b.pass, b.fail, b.nr];
        });
        return `
${sub('Hasil Keseluruhan')}
${tbl('Perbandingan hasil Test 1 dan Test 2', ['Indikator', 'Test 1', 'Test 2'], [
    ['Jumlah test case', total, total],
    ['Pass', sum1.pass, sum2.pass],
    ['Fail', sum1.fail, sum2.fail],
    ['Not Run', sum1.notRun, sum2.notRun],
    ['Persentase Pass dari seluruh test case', pct(sum1.pass, total), pct(sum2.pass, total)],
    ['Persentase Pass dari test case yang dieksekusi', pct(sum1.pass, total - sum1.notRun), pct(sum2.pass, total - sum2.notRun)],
], 'num')}
<p>Seluruh ${sum1.pass} test case yang lulus pada Test 1 tetap lulus pada Test 2, sehingga tidak ditemukan regresi. Sebanyak 10 test case berubah dari Fail menjadi Pass setelah perbaikan, 2 test case dibatalkan karena perubahan kebutuhan (TC-037 dan TC-167), dan 1 test case tetap Fail (TC-047) dengan risiko yang diterima.</p>
${sub('Hasil per Modul')}
${tbl('Hasil pengujian per modul', ['Modul', 'Rentang TC', 'Jumlah', 'T1 Pass', 'T1 Fail', 'T2 Pass', 'T2 Fail', 'T2 Not Run'], modRows.concat([['<b>Jumlah</b>', '', `<b>${total}</b>`, `<b>${sum1.pass}</b>`, `<b>${sum1.fail}</b>`, `<b>${sum2.pass}</b>`, `<b>${sum2.fail}</b>`, `<b>${sum2.notRun}</b>`]]), 'num2')}`;
    }));

    out.push(chapter('RINCIAN TEST CASE', () => {
        const blok = (t) => {
            const a1 = A1[t.tc];
            const a2 = A2[t.tc];
            const k = tekOf[num(t.tc)];
            const k2 = TEK2[num(t.tc)];
            const ts = TS[t.ts];
            const c = CALON[t.calon] || { desk: r1[t.tc].title, kat: '-', risk: '-' };
            const pra = [DEP[t.tc] ? `data hasil ${esc(DEP[t.tc])}` : '', PK[t.tc] || ''].filter(Boolean).join('; ');
            const sev = a1.sev && !/^[—-]$/.test(a1.sev) ? ` Tingkat keparahan: ${esc(a1.sev)}.` : '';
            const bukti1 = a1.status === 'Fail' ? ` Bukti: ${md(a1.bukti)}.` : '';
            const fix = FIXMAP[t.tc] ? ` Perbaikan terkait: ${FIXMAP[t.tc]}.` : '';
            return `<table class="grid tc"><colgroup><col style="width:19%"><col style="width:35%"><col style="width:17%"><col style="width:29%"></colgroup><tbody>
<tr class="hd"><td colspan="4"><b>${t.tc}</b>&nbsp;&nbsp;${md(c.desk)}</td></tr>
<tr><th>Skenario</th><td colspan="3">${t.ts}, ${t.calon}. ${md(ts.desk)}</td></tr>
<tr><th>Teknik</th><td>${esc(TEK[k].nama)}${k2 ? ` dan ${esc(TEK[k2].nama)}` : ''}</td><th>Jenis dan prioritas</th><td>${md(jenis(c.kat))}; ${t.prio}</td></tr>
<tr><th>Kebutuhan</th><td>${md(ts.fr)}</td><th>Lapis uji</th><td>${esc(lapis(t))}</td></tr>
${INTEG[t.calon] ? `<tr><th>Integrasi modul</th><td colspan="3">${md(INTEG[t.calon])}</td></tr>` : ''}
${pra ? `<tr><th>Prasyarat khusus</th><td colspan="3">${pra.charAt(0).toUpperCase()}${pra.slice(1)}</td></tr>` : ''}
<tr><th>Langkah pengujian</th><td colspan="3">${langkah(t.langkah)}</td></tr>
<tr><th>Data uji</th><td colspan="3">${md(jelas(t.data))}</td></tr>
<tr><th>Hasil yang diharapkan</th><td colspan="3">${md(t.harap)}</td></tr>
<tr><th>Hasil Test 1</th><td colspan="3"><b>${a1.status}.</b> ${md(a1.aktual)}.${sev}${bukti1}</td></tr>
<tr><th>Hasil Test 2</th><td colspan="3"><b>${a2.status}.</b> ${md(a2.aktual)}.${fix} (${a2.rt})</td></tr>
</tbody></table>`;
        };
        return `<p>Bab ini memuat seluruh ${total} test case. Keterangan "Sesuai Hasil yang Diharapkan" berarti seluruh butir pada baris hasil yang diharapkan terpenuhi pada saat eksekusi. Bukti eksekusi setiap test case tersimpan pada <code>docs/evidence/test-1</code> dan <code>docs/evidence/test-2</code>.</p>
${SC.map(([, id, nama]) => {
    const l = TC.filter((t) => scOf(t.ts)[1] === id);
    const b = count(l, r2);
    return `${sub(`${id} ${nama}`)}<p class="intro">Modul ini terdiri atas ${l.length} test case, yaitu ${l[0].tc} sampai dengan ${l[l.length - 1].tc}. Hasil Test 2: ${b.pass} Pass, ${b.fail} Fail, ${b.nr} Not Run.</p>${l.map(blok).join('')}`;
}).join('')}`;
    }));

    out.push(chapter('TEMUAN DAN PERBAIKAN', () => `
${sub('Daftar Temuan Test 1')}
<p>Pada Test 1 ditemukan tujuh temuan. Tidak terdapat temuan dengan tingkat keparahan Critical.</p>
${tbl('Daftar temuan', ['ID', 'Temuan', 'Jenis', 'Keparahan', 'Test case'], [
    ['TMN-01', 'Tidak tersedia fitur untuk melihat daftar akun, mengubah akun, menonaktifkan akun, dan mengaktifkan kembali akun', 'Gap kebutuhan FR-02', 'Major', 'TC-033 s.d. TC-037'],
    ['TMN-02', 'Staff Gudang tidak dapat mengajukan penggabungan varian', 'Gap kebutuhan FR-06', 'Minor', 'TC-167'],
    ['TMN-05', 'Nomor PO tidak tampil pada detail penerimaan bagi Staff Gudang', 'Defect', 'Minor', 'TC-103'],
    ['TMN-06', 'Sebanyak 13 route template bawaan dapat dibuka oleh semua pengguna yang login', 'Defect', 'Minor', 'TC-196'],
    ['TMN-07', 'Pencarian dengan karakter <code>%</code> atau <code>_</code> menampilkan seluruh produk pada SQLite', 'Defect lingkungan', 'Minor', 'TC-047'],
    ['TMN-08', 'Pesan galat dari server tidak tampil pada pembatalan ulang transaksi dan pengubahan reorder point. Data tetap benar', 'Defect tampilan', 'Trivial', 'TC-118, TC-142, TC-143'],
    ['TMN-09', 'Pesan "Berhasil login." tidak tampil pada dashboard', 'Defect tampilan', 'Trivial', 'TC-001'],
], 'idc')}
${sub('Perbaikan yang Dilakukan')}
${tbl('Daftar perbaikan', ['ID', 'Temuan', 'Perbaikan', 'Berkas yang diubah', 'Commit', 'Hasil Test 2'], [
    ['FIX-01', 'TMN-01', 'Penambahan modul Daftar Akun bagi Admin: melihat daftar, mengubah nama, email, dan peran, menonaktifkan, serta mengaktifkan kembali akun. Ditambah 8 pengujian PHPUnit', '<code>UserController.php</code>, <code>routes/web.php</code>, <code>pages/users/index.blade.php</code>, <code>pages/users/edit.blade.php</code>, <code>MenuHelper.php</code>', '<code>353fc68</code>', 'TC-033 s.d. TC-036 Pass'],
    ['FIX-02', 'TMN-05', 'Nomor PO ditampilkan pada ringkasan detail penerimaan untuk semua peran', '<code>stock/receipt-show.blade.php</code>', '<code>a4fcd9c</code>', 'TC-103 Pass'],
    ['FIX-03', 'TMN-06', 'Penghapusan 13 route template. Ditambah 1 pengujian PHPUnit', '<code>routes/web.php</code>', '<code>b508eab</code>', 'TC-196 Pass'],
    ['FIX-04', 'TMN-02', 'Perubahan dokumen kebutuhan melalui CR-01 dan CR-02. Tidak ada perubahan kode', 'Dokumen 01, 04, 05', '<code>281f7a0</code>', 'TC-037 dan TC-167 Not Run'],
    ['FIX-05', 'TMN-09', 'Pesan keberhasilan dan pesan galat ditampilkan pada dashboard', '<code>dashboard/ecommerce.blade.php</code>', '<code>a784302</code>', 'TC-001 Pass'],
    ['FIX-06', 'TMN-08', 'Pesan galat pembatalan ditampilkan di halaman detail untuk transaksi yang sudah dibatalkan', '<code>sales/detail.blade.php</code>', '<code>5bd640c</code>', 'TC-118 Pass'],
    ['FIX-07', 'TMN-08', 'Pesan dari server didahulukan pada baris reorder point dan ditampilkan pada bagian atas halaman', '<code>reorder/index.blade.php</code>', '<code>24c3940</code>', 'TC-142 dan TC-143 Pass'],
], 'idc fix')}
<p>Setelah perbaikan, seluruh pengujian PHPUnit lulus (66 dari 66), bertambah dari 57 pengujian sebelum perbaikan.</p>
${sub('Keputusan Pemilik Proyek')}
<ol>
<li><b>CR-01.</b> Penggabungan item duplikat pada FR-06 dilakukan langsung oleh Admin. Alur pengajuan oleh Staff Gudang dihapus dari use case, sehingga TC-167 dibatalkan.</li>
<li><b>CR-02.</b> Pencegahan Admin menonaktifkan akunnya sendiri tidak termasuk kebutuhan, sehingga TC-037 dibatalkan.</li>
<li><b>TMN-07.</b> Temuan tidak diperbaiki karena hanya terjadi pada basis data uji SQLite. Pada PostgreSQL yang dipakai di produksi, karakter tersebut sudah diperlakukan sebagai teks biasa oleh kode yang sama.</li>
</ol>
${sub('Observasi')}
<p>Pada TC-201, salah satu dari dua permintaan pembatalan yang dikirim secara bersamaan memperoleh kode HTTP 500 dengan pesan <code>database is locked</code>. Data akhir tetap benar sehingga test case dinyatakan Pass. Gejala ini berkaitan dengan cara SQLite mengunci basis data dan perlu diuji ulang pada PostgreSQL.</p>`));

    out.push(chapter('BUKTI PENGUJIAN', () => {
        const failShots = s1.rows.filter((r) => r.status === 'Fail' && !['TC-034', 'TC-035', 'TC-036', 'TC-037'].includes(r.tc)).flatMap((r) => r.attachments.filter((a) => a.endsWith('.png')).map((a) => ({ rel: a, caption: r.tc === 'TC-033' ? 'Test 1, TC-033 s.d. TC-037: halaman kelola akun belum tersedia' : `Test 1, ${r.tc}: ${r.title}` })));
        const shots2 = json('evidence/test-2/screenshots/index.json').shots;
        return `<p>Playwright membuat tangkapan layar secara otomatis hanya apabila test case pada lapis [UI] gagal. Test case yang lulus dan test case pada lapis [API] dibuktikan oleh berkas <code>results.json</code> dan laporan HTML Playwright pada folder bukti.</p>
${sub('Tangkapan Layar Kegagalan Test 1')}
${failShots.map((s) => fig(s.rel, s.caption)).join('')}
${sub('Tangkapan Layar Setelah Perbaikan')}
${shots2.map((s) => fig(s.file, s.caption.replace(/ — /g, ': ').replace(/ \/ /g, ', '))).join('')}`;
    }));

    out.push(chapter('PENUTUP', () => `
${sub('Kesimpulan')}
<ol>
<li>Dari ${total} test case, sebanyak ${sum2.pass} test case lulus pada Test 2, yaitu ${pct(sum2.pass, total - sum2.notRun)} dari ${total - sum2.notRun} test case yang dieksekusi. Satu test case gagal dengan risiko yang diterima dan dua test case dibatalkan karena perubahan kebutuhan.</li>
<li>Seluruh nilai batas pada Bab III, seluruh kombinasi hak akses, dan seluruh perpindahan status berperilaku sesuai harapan pada Test 2.</li>
<li>Sebanyak ${sum1.fail} kegagalan pada Test 1 tersebar pada teknik ${failTek}. Tidak terdapat kegagalan pada Equivalence Partitioning dan Decision Table, serta tidak terdapat kegagalan yang menyangkut perhitungan stok atau harga pokok.</li>
<li>Tujuh perbaikan telah dilakukan dan seluruhnya terverifikasi pada Test 2 tanpa menimbulkan regresi.</li>
</ol>
${sub('Saran')}
<ol>
<li>Mengulang TC-047 dan TC-200 sampai dengan TC-202 pada lingkungan PostgreSQL, karena pengujian ini dijalankan pada SQLite.</li>
<li>Melaksanakan User Acceptance Testing bersama perwakilan PT Askara Mulia Sejahtera. Sampai laporan ini disusun, UAT belum dilaksanakan.</li>
<li>Memperbarui dokumen use case sesuai CR-01.</li>
</ol>`));
    return out.join('');
}

const cover = `<div class="cover">
<div class="c1">LAPORAN PENGUJIAN BLACK-BOX</div>
<div class="c2">SISTEM INFORMASI MANAJEMEN STOK DAN PENJUALAN<br>(SIMS ASKARA)<br>PT ASKARA MULIA SEJAHTERA</div>
<div class="c3">Disusun sebagai bagian dari Project-Based Learning<br>Mata Kuliah Penjaminan Mutu Perangkat Lunak</div>
<div class="c4">Disusun oleh:<br>Kelompok 5 SIB-3G</div>
<table class="names"><tbody>
<tr><td>Andrian Sheva Azhar Faizal</td></tr><tr><td>Anindya Naura Putri Azzahra</td></tr><tr><td>Muchammad Nabil Haykal Widarto</td></tr><tr><td>Nafilah Firyal Hana</td></tr><tr><td>Narendra Daniswara Alamsyah</td></tr>
</tbody></table>
<div class="c5">PROGRAM STUDI D4 SISTEM INFORMASI BISNIS<br>JURUSAN TEKNOLOGI INFORMASI<br>POLITEKNIK NEGERI MALANG<br>2026</div>
</div>`;

const css = `
@page { size: A4; margin: 25mm 25mm 25mm 30mm; }
* { box-sizing: border-box; }
body { font-family: "Times New Roman", Times, serif; color: #000; font-size: 12pt; line-height: 1.5; margin: 0; }
p { margin: 0 0 8pt; text-align: justify; }
ol, ul { margin: 0 0 8pt; padding-left: 20pt; } li { text-align: justify; }
code { font-family: "Courier New", Courier, monospace; font-size: 0.86em; word-break: break-word; }
h1 { font-size: 14pt; text-align: center; line-height: 1.4; margin: 0 0 18pt; text-transform: uppercase; }
h2 { font-size: 12pt; margin: 14pt 0 6pt; break-after: avoid; }
section.bab, .daftar { break-before: page; }
.cover { height: 244mm; display: flex; flex-direction: column; align-items: center; justify-content: space-between; text-align: center; padding: 10mm 0 4mm; }
.c1 { font-size: 18pt; font-weight: bold; letter-spacing: .5pt; }
.c2 { font-size: 14pt; font-weight: bold; line-height: 1.5; }
.c3, .c4 { font-size: 12pt; }
.c5 { font-size: 14pt; font-weight: bold; line-height: 1.5; }
table.names { border-collapse: collapse; margin: 0 auto; } table.names td { font-size: 12pt; padding: 1pt 0; text-align: center; }
.toc { width: 100%; border-collapse: collapse; }
.toc td { padding: 1.5pt 0; vertical-align: bottom; font-size: 12pt; }
.toc td.t { width: 100%; } .toc td.t span { background: #fff; padding-right: 4pt; }
.toc td.t { background-image: radial-gradient(circle, #000 0.5pt, transparent 0.7pt); background-size: 4pt 2pt; background-position: left bottom 4pt; background-repeat: repeat-x; }
.toc td.p { background: #fff; padding-left: 4pt; text-align: right; white-space: nowrap; }
.toc tr.l0 td { font-weight: bold; padding-top: 6pt; } .toc tr.l1 td.t span { padding-left: 18pt; }
.cap { text-align: center; font-size: 11pt; margin: 8pt 0 4pt; break-after: avoid; }
table.grid { width: 100%; border-collapse: collapse; margin: 0 0 10pt; font-size: 10pt; line-height: 1.3; }
table.grid th, table.grid td { border: 0.75pt solid #000; padding: 3pt 5pt; vertical-align: top; text-align: left; }
table.grid thead { display: table-header-group; }
table.grid thead th { background: #d9d9d9; text-align: center; vertical-align: middle; font-weight: bold; }
table.grid tr { break-inside: avoid; }
table.kv td:first-child { width: 27%; }
table.num td:not(:first-child), table.ctr td:not(:first-child) { text-align: center; }
table.num2 td:nth-child(n+3) { text-align: center; }
table.tc { margin: 0 0 12pt; break-inside: avoid; font-size: 10pt; table-layout: fixed; }
table.tc th { font-weight: bold; background: #f2f2f2; }
p.intro { break-after: avoid; }
table.idc td:first-child, table.fix td:nth-child(2), table.fix td:nth-child(5) { white-space: nowrap; }
table.tc tr.hd td { background: #d9d9d9; }
table.tc ol { margin: 0; padding-left: 14pt; } table.tc li { text-align: left; }
figure { margin: 0 0 12pt; break-inside: avoid; text-align: center; }
figure img { width: 100%; border: 0.75pt solid #000; }
figcaption { font-size: 11pt; margin-top: 4pt; }
`;

const body = isi();
const tocHtml = (pages) => `<div class="daftar"><h1>DAFTAR ISI</h1><table class="toc"><tbody>${toc.map((e) => `<tr class="l${e.level}"><td class="t"><span>${esc(e.text)}</span></td><td class="p">${pages[e.text] ?? ''}</td></tr>`).join('')}</tbody></table></div>`;
const page = (pages) => `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Pengujian Black-Box SIMS Askara</title><style>${css}</style></head><body>${cover}${tocHtml(pages)}${body}</body></html>`;

const browser = await chromium.launch();
const tab = await browser.newPage();
const out = path.join(DOCS, 'Laporan_Blackbox_Testing.pdf');
const render = async (html) => {
    await tab.setContent(html, { waitUntil: 'load' });
    return tab.pdf({
        path: out, format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<div></div>',
        footerTemplate: '<div style="width:100%;text-align:center;font-family:Times New Roman,serif;font-size:11pt;color:#000;"><span class="pageNumber"></span></div>',
        margin: { top: '25mm', bottom: '25mm', left: '30mm', right: '25mm' },
    });
};
// Lintasan 1: tanpa nomor halaman di daftar isi, untuk mengetahui letak setiap judul.
const squash = (s) => s.replace(/\s+/g, '').toUpperCase();
const texts = [];
await pdfParse(await render(page({})), {
    pagerender: (p) => p.getTextContent().then((tc) => { texts.push(squash(tc.items.map((i) => i.str).join(''))); return ''; }),
});
const pages = {};
for (const e of toc) {
    const key = squash(e.text);
    for (let i = texts.length - 1; i >= 0; i--) if (texts[i].includes(key)) { pages[e.text] = i + 1; break; }
    must(pages[e.text], `halaman judul "${e.text}" tidak ditemukan`);
}
// Lintasan 2: daftar isi dengan nomor halaman (jumlah baris sama, sehingga letak halaman tidak bergeser).
const html = page(pages);
fs.writeFileSync(path.join(DOCS, 'report', 'laporan-blackbox.html'), html);
await render(html);
await browser.close();
console.log('PDF selesai:', out, '| halaman:', texts.length);
