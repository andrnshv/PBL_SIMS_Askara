// Generator "LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA" (PDF).
// Data diambil dari dokumen docs/0x_*.md dan hasil eksekusi docs/evidence/test-{1,2}/summary.json.
// Pemakaian (dari folder proyek): node docs/report/build-report.mjs
// Keluaran: docs/report/laporan.html dan docs/Laporan_Testing_Final.pdf
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOCS = path.join(ROOT, 'docs');
const read = (f) => fs.readFileSync(path.join(DOCS, f), 'utf8');
const json = (f) => JSON.parse(fs.readFileSync(path.join(DOCS, f), 'utf8'));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Markdown inline sederhana: `kode`, **tebal**, *miring*. */
const md = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
const img = (rel) => `data:image/png;base64,${fs.readFileSync(path.join(ROOT, rel)).toString('base64')}`;
const fmtPct = (n, t) => `${((n / t) * 100).toFixed(2).replace('.', ',')}%`;

// ------------------------------------------------------------------ data
const s1 = json('evidence/test-1/summary.json');
const s2 = json('evidence/test-2/summary.json');
const t1 = Object.fromEntries(s1.rows.map((r) => [r.tc, r]));
const t2 = Object.fromEntries(s2.rows.map((r, i) => [r.tc, { ...r, rt: `RT-${String(i + 1).padStart(3, '0')}` }]));

const tsRows = [...read('04_Test_Scenario.md').matchAll(/^\| (TS-\d+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| (P[012]) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$/gm)].map((m) => ({
    id: m[1], modul: m[2].trim(), desk: m[3].trim(), kat: m[4].trim(), prio: m[7], risk: m[8].trim(), fr: m[10].trim(),
}));
const tcRows = [...read('05_Test_Case.md').matchAll(/^\| (TC-\d{3}) \| (TS-\d+) \| ([A-Z]+-\d{3}) \| .* \| (P[012]) \|$/gm)].map((m) => ({ tc: m[1], ts: m[2], calon: m[3], p: m[4] }));

const FIX = {
    'TC-033': 'FIX-01', 'TC-034': 'FIX-01', 'TC-035': 'FIX-01', 'TC-036': 'FIX-01', 'TC-103': 'FIX-02', 'TC-196': 'FIX-03',
    'TC-037': 'FIX-04', 'TC-167': 'FIX-04', 'TC-001': 'FIX-05', 'TC-118': 'FIX-06', 'TC-142': 'FIX-07', 'TC-143': 'FIX-07',
};
const CR = { 'TC-037': 'CR-02', 'TC-167': 'CR-01' };
const finalStatus = (id) => {
    if (CR[id]) return `Dibatalkan (${CR[id]})`;
    if (t1[id].status === 'Pass' && t2[id].status === 'Pass') return 'Lulus';
    if (t1[id].status === 'Fail' && t2[id].status === 'Pass') return 'Lulus setelah perbaikan';
    return 'Gagal — risiko diterima';
};

const SC = [
    [9, 'SC-01 Autentikasi'], [13, 'SC-02 Hak akses'], [15, 'SC-03 Manajemen akun'], [21, 'SC-04 Produk'], [26, 'SC-05 Varian'],
    [30, 'SC-06 Supplier'], [37, 'SC-07 Purchase Order'], [44, 'SC-08 Stok masuk'], [51, 'SC-09 Penjualan'], [56, 'SC-10 Opname'],
    [58, 'SC-11 Stok & riwayat'], [60, 'SC-12 Reorder point'], [63, 'SC-13 Notifikasi'], [66, 'SC-14 Rename'], [70, 'SC-15 Merge'],
    [75, 'SC-16 Migrasi Accurate'], [78, 'SC-17 Dashboard'], [83, 'SC-18 Ekspor PDF'], [86, 'SC-19–21 Pelengkap'], [89, 'SC-22 Integrasi'], [92, 'SC-23 Concurrency'],
];
const scOf = (ts) => SC.find(([max]) => Number(ts.slice(3)) <= max)[1];

function perGroup(keyFn, summary) {
    const m = new Map();
    for (const r of tcRows) {
        const k = keyFn(r);
        if (!m.has(k)) m.set(k, { pass: 0, fail: 0, nr: 0 });
        const st = summary[r.tc].status;
        m.get(k)[st === 'Pass' ? 'pass' : st === 'Fail' ? 'fail' : 'nr']++;
    }
    return m;
}

const phpunit1 = (fs.readFileSync(path.join(DOCS, 'evidence/test-1/phpunit-baseline.txt'), 'utf8').match(/\{"tool".*\}/) || [''])[0];
const phpunit2 = (fs.readFileSync(path.join(DOCS, 'evidence/test-2/phpunit-regresi.txt'), 'utf8').match(/\{"tool".*\}/) || [''])[0];
const shots2 = json('evidence/test-2/screenshots/index.json').shots;
const logFile = path.join(ROOT, 'storage/logs/laravel.log');
const lockLines = fs.existsSync(logFile)
    ? fs.readFileSync(logFile, 'utf8').split(/\r?\n/).filter((l) => /^\[2026-12-06 19:[3-5]\d:\d\d\] e2e\.ERROR: .*database is locked/.test(l)).map((l) => l.slice(0, 260) + ' …')
    : [];

// ------------------------------------------------------------------ komponen
const badge = (txt, cls) => `<span class="badge ${cls}">${esc(txt)}</span>`;
const sevCls = { Critical: 'b-crit', Major: 'b-major', Minor: 'b-minor', Trivial: 'b-trivial' };
const stCls = (s) => (s === 'Pass' ? 'b-pass' : s === 'Fail' ? 'b-fail' : 'b-nr');
const table = (head, rows, cls = '') => `<table class="${cls}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const section = (no, title, body) => `<section><h2><span class="no">${no}.</span> ${esc(title)}</h2>${body}</section>`;
const card = (label, value, sub, accent) => `<div class="card ${accent}"><div class="lbl">${esc(label)}</div><div class="val">${value}</div><div class="sub">${esc(sub)}</div></div>`;
const note = (html, cls = 'info') => `<div class="note ${cls}">${html}</div>`;

// ------------------------------------------------------------------ isi
const totalTC = tcRows.length;
const sum1 = s1.summary;
const sum2 = s2.summary;

const cover = `
<div class="cover">
  <div class="cover-top">PT ASKARA MULIA SEJAHTERA • PROJECT-BASED LEARNING • SOFTWARE QUALITY ASSURANCE</div>
  <h1>LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA</h1>
  <div class="cover-sub">Sistem Informasi Manajemen Stok dan Penjualan PT Askara Mulia Sejahtera</div>
  <div class="cover-meta">End-to-End Testing (Playwright) • Test 1 → Perbaikan → Test 2 • Traceability Matrix</div>
</div>
<div class="cards">
  ${card('Test case', `${totalTC}`, '92 test scenario • 23 butir scope', 'navy')}
  ${card('Test 1', `${sum1.pass}/${totalTC} Pass`, `${fmtPct(sum1.pass, totalTC)} • ${sum1.fail} Fail`, 'red')}
  ${card('Test 2', `${sum2.pass}/${totalTC} Pass`, `${fmtPct(sum2.pass, totalTC)} • ${sum2.fail} Fail • ${sum2.notRun} Not Run`, 'green')}
  ${card('Perbaikan', '7 FIX', 'seluruhnya terverifikasi Test 2', 'orange')}
</div>
${table(['Atribut', 'Keterangan'], [
    ['Nama proyek', 'Pengembangan Sistem Informasi Manajemen Stok dan Penjualan untuk Meningkatkan Akurasi dan Konsistensi Data Produk pada PT Askara Mulia Sejahtera'],
    ['Penyusun', 'Kelompok 5 SIB-3G — Andrian Sheva Azhar Faizal, Anindya Naura Putri Azzahra (PM), Muchammad Nabil Haykal Widarto, Nafilah Firyal Hana, Narendra Daniswara Alamsyah'],
    ['Institusi', 'Jurusan Teknologi Informasi, D4 Sistem Informasi Bisnis, Politeknik Negeri Malang'],
    ['Dosen pengampu', 'Dr. Rakhmat Arianto, S.ST., M.Kom. (Penjaminan Mutu Perangkat Lunak); Pramana Yoga Saputra, S.Kom., M.MT. (Manajemen Proyek SI); Ade Ismail, S.Kom., M.Ti. (Pemrograman Web Lanjut)'],
    ['Tanggal pengujian', '6 Desember 2026 (Test 1: 17.37–17.53 WIB; Test 2: 19.34–19.53 WIB)'],
    ['Versi kode diuji', '<code>main@fce5a1d</code> (Test 1) → branch <code>qa/e2e-testing</code> <code>2ea3426</code> (Test 2)'],
    ['Status UAT', badge('BELUM DILAKUKAN', 'b-nr') + ' — ditunda atas keputusan pemilik proyek'],
], 'kv')}
${note('<b>Prinsip laporan.</b> Seluruh angka, hasil aktual, dan bukti berasal dari eksekusi nyata pada lingkungan uji terisolasi (SQLite, <code>APP_ENV=e2e</code>). Basis data produksi (Supabase/PostgreSQL) tidak disentuh. Tidak ada hasil, bukti, atau responden yang dikarang. Penyusunan script dan dokumen dibantu asisten AI (Claude Code); seluruh hasil ditinjau tim.')}
`;

const sec1 = section(1, 'Identitas Proyek', table(['ID', 'Atribut', 'Keterangan'], [
    ['PRJ-01.1', 'Sponsor', 'PT Askara Mulia Sejahtera'],
    ['PRJ-01.3', 'Manajer Proyek', 'Anindya Naura Putri Azzahra'],
    ['PRJ-01.5', 'Teknologi', 'Laravel 13.36.0, PHP 8.3.30, Blade + Alpine.js + Tailwind CSS 4, Vite 7, DomPDF'],
    ['PRJ-01.6', 'Basis data produksi', 'PostgreSQL (Supabase) — <b>tidak disentuh</b>'],
    ['PRJ-01.7', 'Basis data pengujian', 'SQLite lokal <code>database/e2e.sqlite</code>, <code>APP_ENV=e2e</code>, tanpa <code>.env</code> di folder uji'],
    ['—', 'Alat uji', '<code>@playwright/test</code> 1.56.1 (Chromium), PHPUnit 12, Node 24.21.0'],
    ['—', 'Kriteria dosen', '<code>Peta Langkah Scenario EMPEROR.pdf</code> — calon scenario → test scenario → Peta Langkah; 4 tahap; 4 karakteristik mutu ISO/IEC 25010'],
]));

const sec2 = section(2, 'Ringkasan Eksekutif', `
<p>Pengujian end-to-end dilakukan terhadap seluruh fitur SIMS Askara yang ditemukan pada kode (93 route, 18 fitur, 4 peran pengguna) dengan <b>${totalTC} test case</b> otomatis Playwright yang diturunkan dari 205 calon scenario dan 92 test scenario. Pengujian dilakukan dua kali sesuai siklus Test 1 → Perbaikan → Test 2.</p>
${table(['Indikator', 'Test 1', 'Test 2', 'Perubahan'], [
    ['Pass', sum1.pass, sum2.pass, `+${sum2.pass - sum1.pass}`],
    ['Fail', sum1.fail, sum2.fail, `−${sum1.fail - sum2.fail}`],
    ['Not Run', sum1.notRun, sum2.notRun, `+${sum2.notRun - sum1.notRun}`],
    ['% Pass (dari 202)', fmtPct(sum1.pass, totalTC), fmtPct(sum2.pass, totalTC), '+4,95 poin'],
    ['% Pass (dari yang dieksekusi)', fmtPct(sum1.pass, totalTC), fmtPct(sum2.pass, totalTC - sum2.notRun), '+5,94 poin'],
    ['Temuan Critical / Major terbuka', '0 / 1', '0 / 0', '−1 Major'],
    ['PHPUnit', '57/57', '66/66', '+9 test baru'],
], 'num')}
<ul>
<li><b>Tidak ada temuan Critical.</b> Integritas stok, harga pokok rata-rata tertimbang, histori transaksi setelah rename/merge, penolakan hak akses di server, dan transaksi bersamaan lulus pada kedua pengujian. Pemeriksaan invarian akhir membuktikan <code>current_stock</code> = Σ pergerakan untuk seluruh varian.</li>
<li><b>7 temuan</b> pada Test 1 (1 Major, 4 Minor, 2 Trivial; 2 di antaranya gap kebutuhan). <b>7 FIX</b> dikerjakan (6 perubahan kode, 1 perubahan dokumen kebutuhan) dan <b>seluruhnya terverifikasi</b> oleh Test 2 tanpa regresi.</li>
<li>Sisa 1 Fail (TC-047) merupakan perilaku khusus SQLite yang diterima sebagai risiko; 2 test case dibatalkan oleh <i>change request</i> CR-01 dan CR-02.</li>
<li>UAT <b>belum dilakukan</b> dan dijadwalkan bersama mitra.</li>
</ul>`);

const sec3 = section(3, 'Analisis Sistem', `
${table(['Fitur', 'Peran', 'Kebutuhan'], [
    ['F-01 Autentikasi (login, logout, rate limit, tambah akun)', 'Semua; tambah akun: Admin', 'FR-01, FR-02'],
    ['F-02 Hak akses berbasis peran', 'Semua', 'FR-01'],
    ['F-03 Dashboard konsolidasi', 'Semua', 'FR-15, NFR-04'],
    ['F-05/F-06 Produk induk & varian', 'Lihat: semua; kelola: Admin', 'FR-03, FR-13'],
    ['F-07 Rename produk/varian + log', 'Staff Gudang (Admin)', 'FR-04, FR-05'],
    ['F-08 Merge varian + log', 'Admin', 'FR-06'],
    ['F-09 Migrasi data Accurate', 'Staff Gudang; buat varian/buka ulang: Admin', 'Migrasi'],
    ['F-10 Penjualan POS, pembatalan, PDF', 'Staff Penjualan', 'FR-12, FR-16'],
    ['F-11 Daftar & riwayat stok, PDF', 'Semua', 'FR-11, FR-13'],
    ['F-12 Stok masuk, penerimaan, void, PDF', 'Staff Gudang, Staff Pembelian', 'FR-08, FR-14'],
    ['F-13 Stock opname, PDF', 'Kelola: Staff Gudang; lihat: semua staf', 'FR-09'],
    ['F-14 Reorder point', 'Lihat: semua; ubah: Staff Pembelian', 'FR-07, FR-10'],
    ['F-15/F-16 Purchase Order & Supplier', 'Staff Pembelian', 'FR-14'],
    ['F-17 Notifikasi email stok', 'Otomatis', 'FR-10'],
    ['F-19 Manajemen akun (ditambahkan FIX-01)', 'Admin', 'FR-02'],
])}
${note('Admin selalu lolos <code>RoleMiddleware</code>; akun nonaktif dikeluarkan pada permintaan berikutnya. Setelah perbaikan, jumlah route menjadi 85 (93 − 13 route template + 5 route manajemen akun).')}`);

const sec4 = section(4, 'Proposal dan Project Charter Pengujian', `
<h3>4.1 Tujuan</h3>
<ol><li>Memverifikasi FR-01 s.d. FR-16 sesuai Use Case dan Scope Statement.</li><li>Memastikan hak akses ditegakkan di server dan konsisten dengan menu.</li><li>Memastikan integritas stok, harga pokok, dan histori transaksi (NFR-02).</li><li>Menemukan, memperbaiki, dan memverifikasi ulang bug.</li><li>Menilai kesiapan pengguna melalui UAT.</li><li>Menghasilkan script otomatis yang dapat dijalankan ulang.</li></ol>
<h3>4.2 Metodologi</h3>
<p>Black-box end-to-end pada dua lapis — <b>[UI]</b> melalui Chromium dan <b>[API]</b> melalui permintaan HTTP langsung — dilengkapi pemeriksaan basis data baca-saja <b>[DB]</b> dan log email <b>[LOG]</b>. Teknik: equivalence partitioning, boundary value analysis, state transition, matriks hak akses, uji integrasi, dan uji paralel.</p>
${table(['ID', 'Karakteristik (ISO/IEC 25010)', 'Cakupan'], [
    ['QC-01', 'Functional Suitability', 'FR-01 s.d. FR-16, kriteria penerimaan Scope Statement'],
    ['QC-02', 'Security', 'Autentikasi, rate limit, akun nonaktif, 403 per peran, mass assignment'],
    ['QC-03', 'Reliability', 'NFR-02 histori, NFR-03 transaksi bersamaan, invarian stok'],
    ['QC-04', 'Performance Efficiency', 'NFR-04 dashboard &lt; 3 detik (lingkungan lokal)'],
])}
<h3>4.3 Risiko Utama dan Mitigasi</h3>
${table(['ID', 'Risiko', 'Mitigasi'], [
    ['RK-01', 'Tidak sengaja menulis ke basis data Supabase', 'Folder uji tanpa <code>.env</code>; pengaman script menolak selain SQLite <code>APP_ENV=e2e</code>'],
    ['RK-02', 'Perbedaan SQLite vs PostgreSQL', 'Dicatat sebagai batasan; temuan khusus SQLite ditandai'],
    ['RK-05', 'Perubahan <code>main</code> selama pengujian', 'Basis kode dibekukan di <code>fce5a1d</code>; hanya FIX tercatat yang masuk'],
    ['RK-06', 'Perbaikan menimbulkan regresi', 'Test 2 menjalankan ulang seluruh 202 TC + PHPUnit'],
    ['RK-08', 'Mitra tidak tersedia untuk UAT', 'UAT ditandai belum dilakukan, tidak dikarang'],
])}
<h3>4.4 Kriteria Keberhasilan</h3>
${table(['ID', 'Kriteria', 'Status akhir'], [
    ['EX-01', 'Setiap FR memiliki test scenario', badge('Terpenuhi', 'b-pass')],
    ['EX-02', '100% TC P0 dieksekusi', badge('Terpenuhi (75/75)', 'b-pass')],
    ['EX-03', 'Tidak ada bug Critical terbuka', badge('Terpenuhi', 'b-pass')],
    ['EX-04', 'Pass Test 2 ≥ 95% dari TC dieksekusi', badge('Terpenuhi (99,50%)', 'b-pass')],
    ['EX-05', 'PHPUnit tetap lulus setelah perbaikan', badge('Terpenuhi (66/66)', 'b-pass')],
    ['EX-06', 'Dashboard &lt; 3 detik', badge('Terpenuhi (lokal)', 'b-pass')],
    ['EX-07', 'UAT bersama mitra', badge('Belum dilakukan', 'b-nr')],
    ['EX-08', 'Traceability lengkap', badge('Terpenuhi', 'b-pass')],
])}`);

const sec5 = section(5, 'Urutan Pengujian', table(['ID', 'Tahapan', 'Aktivitas', 'Output', 'Status'], [
    ['ST-01', 'Perencanaan', 'Analisis dokumen & kode; dokumen 01–05; lingkungan, akun, data, Playwright', 'Dokumen 01–05, script <code>tests/e2e</code>', badge('Selesai', 'b-pass')],
    ['ST-02', 'Test 1', 'Eksekusi 202 TC pada <code>fce5a1d</code> tanpa perubahan kode', '<code>06_Laporan_Test_1.md</code>, bukti', badge('Selesai', 'b-pass')],
    ['ST-03', 'Perbaikan', '7 FIX sesuai urutan severity; satu FIX satu commit; regresi PHPUnit', '<code>07_Tahapan_Perbaikan.md</code>', badge('Selesai', 'b-pass')],
    ['ST-04', 'Test 2', 'Retest seluruh 202 TC', '<code>08_Laporan_Test_2.md</code>, bukti', badge('Selesai', 'b-pass')],
    ['ST-05', 'UAT', 'Pengujian penerimaan bersama perwakilan mitra', '<code>09_UAT.md</code>', badge('Ditunda', 'b-nr')],
    ['ST-06', 'Laporan Akhir', 'Traceability, evaluasi mutu, laporan PDF', '<code>10_Traceability_Matrix.md</code>, PDF ini', badge('Selesai (UAT menyusul)', 'b-minor')],
]));

const scopeIn = [...read('03_Scope_Pengujian.md').matchAll(/^\| (SC-\d+) \| ([^|]+) \| ([^|]+) \| [^|]+ \| (Critical|High|Medium|Low) \| (\d+) \|$/gm)];
const prioCls = { Critical: 'b-crit', High: 'b-major', Medium: 'b-minor', Low: 'b-trivial' };
const scopeOut = [...read('03_Scope_Pengujian.md').matchAll(/^\| (SC-(?:2[4-9]|3[01])) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| — \| Tidak diuji \|$/gm)];
const sec6 = section(6, 'Scope Pengujian', `
<h3>6.1 In Scope (urutan pengujian mengikuti aliran data)</h3>
${table(['Urutan', 'ID', 'Modul/Fitur', 'Kategori', 'Prioritas'], scopeIn.map((m) => [m[5], m[1], md(m[2].replace(/\s*\(F-.*$/, '').slice(0, 120)), md(m[3]), badge(m[4], prioCls[m[4]])]))}
<h3>6.2 Out of Scope</h3>
${table(['ID', 'Item', 'Alasan'], scopeOut.map((m) => [m[1], md(m[2]), md(m[4])]))}`);

const sec7 = section(7, 'Test Scenario', `
<p>205 calon scenario (200 selected, 2 needs-clarification, 3 deferred) dikelompokkan menjadi 92 test scenario. Setiap scenario memiliki sumber <code>file:baris</code> pada kode (lihat dokumen 04).</p>
${table(['ID TS', 'Modul', 'Deskripsi Skenario', 'Kategori', 'Prioritas', 'Kebutuhan'], tsRows.map((t) => [t.id, md(t.modul), md(t.desk), md(t.kat), t.prio, md(t.fr)]), 'small')}`);

const lap = { UI: 123, API: 71, 'UI + API': 7, DB: 1 };
const sec8 = section(8, 'Test Case', `
<p>Setiap calon scenario terpilih diturunkan menjadi satu test case dengan format Peta Langkah (Langkah · Endpoint · UI · Expected). Rincian langkah, data uji, dan hasil yang diharapkan seluruh 202 test case terdapat pada dokumen <code>05_Test_Case.md</code>; ringkasan per test case beserta hasilnya ada di Lampiran A.</p>
<div class="two">
${table(['Prioritas', 'Jumlah'], [['P0', 75], ['P1', 92], ['P2', 35], ['<b>Total</b>', '<b>202</b>']], 'num')}
${table(['Lapis', 'Jumlah'], Object.entries(lap).map(([k, v]) => [k, v]).concat([['<b>Total</b>', '<b>202</b>']]), 'num')}
</div>
${note('Data uji dibuat melalui endpoint aplikasi dengan prefiks <code>TCnnn</code> (DU-02/DU-03). Basis data uji di-reset sebelum setiap run. Akun uji: 9 akun (4 peran, nonaktif, dan 4 akun khusus).')}`);

const grp = (summary) => [...perGroup((r) => scOf(r.ts), summary).entries()].map(([k, v]) => {
    const t = v.pass + v.fail + v.nr;
    return [k, t, v.pass, v.fail, v.nr, `${((v.pass / t) * 100).toFixed(1).replace('.', ',')}%`];
});
const FAILS = [
    ['TC-001', 'TMN-09', 'Pesan "Berhasil login." tidak tampil di dashboard', 'Trivial'],
    ['TC-033 s.d. TC-036', 'TMN-01', 'Halaman kelola akun tidak tersedia (gap FR-02)', 'Major'],
    ['TC-037', 'TMN-01', 'AKUN-005 tidak dapat diuji (needs-clarification)', 'Minor'],
    ['TC-047', 'TMN-07', '<code>%</code>/<code>_</code> menampilkan seluruh produk (khusus SQLite)', 'Minor'],
    ['TC-103', 'TMN-05', 'Nomor PO tidak tampil bagi Staff Gudang', 'Minor'],
    ['TC-118', 'TMN-08', 'Pesan "Transaksi ini sudah dibatalkan." tidak tampil (data aman)', 'Trivial'],
    ['TC-142, TC-143', 'TMN-08', 'Pesan server reorder point diganti teks generik (data aman)', 'Trivial'],
    ['TC-167', 'TMN-02', 'Pengajuan merge oleh Staff Gudang tidak tersedia (gap FR-06)', 'Minor'],
    ['TC-196', 'TMN-06', '13 route template masih dapat diakses', 'Minor'],
];
const sec9 = section(9, 'Hasil Test 1', `
<div class="cards">
  ${card('Pass', sum1.pass, fmtPct(sum1.pass, totalTC), 'green')}
  ${card('Fail', sum1.fail, fmtPct(sum1.fail, totalTC), 'red')}
  ${card('Not Run', sum1.notRun, fmtPct(sum1.notRun, totalTC), 'grey')}
  ${card('PHPUnit', '57/57', '319 assertion', 'navy')}
</div>
<h3>9.1 Rekap per Modul</h3>
${table(['Modul', 'Total', 'Pass', 'Fail', 'Not Run', '% Pass'], grp(t1), 'num small')}
<h3>9.2 Test Case Gagal</h3>
${table(['ID TC', 'Temuan', 'Hasil Aktual (ringkas)', 'Severity'], FAILS.map((f) => [f[0], f[1], f[2], badge(f[3], sevCls[f[3]])]))}
${note('Test 1 dieksekusi dua kali dengan hasil identik; eksekusi pertama tidak menghasilkan laporan JSON karena kesalahan konfigurasi reporter. Pada TC-201 satu permintaan paralel mengembalikan HTTP 500 (<code>database is locked</code>) namun data tetap benar — dicatat sebagai observasi OBS-01.', 'warn')}`);

const TMN = [
    ['TMN-01', 'Tidak ada fitur daftar, ubah, nonaktifkan, aktifkan kembali akun', 'Gap FR-02', 'Major', 'Tinggi', 'FIX-01'],
    ['TMN-02', 'Staff Gudang tidak dapat mengajukan merge', 'Gap FR-06', 'Minor', 'Sedang', 'FIX-04 (CR-01)'],
    ['TMN-05', 'Nomor PO tidak tampil di detail penerimaan bagi Staff Gudang', 'Defect', 'Minor', 'Sedang', 'FIX-02'],
    ['TMN-06', '13 route template terbuka untuk semua pengguna login', 'Defect', 'Minor', 'Sedang', 'FIX-03'],
    ['TMN-07', 'Wildcard <code>%</code>/<code>_</code> tidak di-escape pada SQLite', 'Defect (lingkungan)', 'Minor', 'Rendah', 'Risiko diterima'],
    ['TMN-08', 'Pesan galat server tidak tampil (pembatalan ulang, reorder point)', 'Defect (tampilan)', 'Trivial', 'Rendah', 'FIX-06, FIX-07'],
    ['TMN-09', 'Pesan "Berhasil login." tidak tampil', 'Defect (tampilan)', 'Trivial', 'Rendah', 'FIX-05'],
];
const sec10 = section(10, 'Daftar Bug dan Severity', `
<div class="cards">
  ${card('Critical', '0', 'tidak ditemukan', 'red')}
  ${card('Major', '1', 'TMN-01', 'orange')}
  ${card('Minor', '4', 'TMN-02, 05, 06, 07', 'yellow')}
  ${card('Trivial', '2', 'TMN-08, 09', 'grey')}
</div>
${table(['ID', 'Temuan', 'Jenis', 'Severity', 'Prioritas', 'Penyelesaian'], TMN.map((t) => [t[0], t[1], t[2], badge(t[3], sevCls[t[3]]), t[4], t[5]]))}
${note('Beberapa temuan audit kode sebelumnya <b>tidak terbukti</b> pada <code>fce5a1d</code> (impor <code>0.500</code>, harga pokok saat merge/void, pembatalan setelah merge, rate limit login, <code>SetLocale</code>). Temuan hanya dilaporkan bila terbukti melalui eksekusi.')}`);

const FIXES = [
    ['FIX-01', 'TC-033–036', 'Modul Daftar Akun (Admin): lihat, ubah nama/email/peran, nonaktifkan, aktifkan kembali; 8 test PHPUnit', 'UserController (baru), routes, views users/*, MenuHelper', '353fc68'],
    ['FIX-02', 'TC-103', 'Nomor PO tampil di ringkasan penerimaan untuk semua peran', 'stock/receipt-show.blade.php', 'a4fcd9c'],
    ['FIX-03', 'TC-196', 'Hapus 13 route template; 1 test PHPUnit', 'routes/web.php', 'b508eab'],
    ['FIX-04', 'TC-167, TC-037', 'Perubahan dokumen: CR-01 (merge oleh Admin), CR-02 (AKUN-005 bukan kebutuhan)', 'docs 01, 04, 05', '281f7a0'],
    ['FIX-05', 'TC-001', 'Render pesan flash di dashboard', 'dashboard/ecommerce.blade.php', 'a784302'],
    ['FIX-06', 'TC-118', 'Galat pembatalan tampil di luar modal', 'sales/detail.blade.php', '5bd640c'],
    ['FIX-07', 'TC-142, TC-143', 'Pesan server reorder point didahulukan dan tampil di banner', 'reorder/index.blade.php', '24c3940'],
];
const sec11 = section(11, 'Tahapan Perbaikan', `
<p>Urutan: Major prioritas tinggi → Minor → Trivial (tidak ada Critical). Satu FIX satu commit di branch lokal <code>qa/e2e-testing</code> (tidak di-push). Laravel Boost dipasang sebelum perubahan kode pertama sesuai <code>CLAUDE.md</code>.</p>
${table(['ID FIX', 'ID TC', 'Perbaikan', 'File diubah', 'Commit', 'Status'], FIXES.map((f) => [f[0], f[1], f[2], md(f[3]), `<code>${f[4]}</code>`, badge('Terverifikasi', 'b-pass')]))}
${table(['Keputusan pemilik proyek', 'Isi'], [
    ['CR-01', 'FR-06: penggabungan item duplikat dilakukan langsung oleh Admin; alur pengajuan Staff Gudang dihapus dari Use Case'],
    ['CR-02', 'AKUN-005 (Admin dicegah menonaktifkan akun sendiri) bukan kebutuhan; risiko diterima'],
    ['TMN-07', 'Tidak diperbaiki; perilaku khusus SQLite, PostgreSQL produksi sudah meng-escape wildcard'],
])}
${note(`Regresi PHPUnit setelah perbaikan: <code>${esc(phpunit2)}</code>`)}`);

const CHANGES = s2.rows.filter((r) => t1[r.tc].status !== r.status).map((r) => [r.tc, badge(t1[r.tc].status, stCls(t1[r.tc].status)), badge(r.status, stCls(r.status)), FIX[r.tc] || '—', CR[r.tc] ? `Dibatalkan oleh ${CR[r.tc]}` : r.tc === 'TC-047' ? 'Risiko diterima' : 'Perbaikan terverifikasi']);
const sec12 = section(12, 'Hasil Test 2 (Retest)', `
<div class="cards">
  ${card('Pass', sum2.pass, fmtPct(sum2.pass, totalTC), 'green')}
  ${card('Fail', sum2.fail, 'TC-047 (risiko diterima)', 'red')}
  ${card('Not Run', sum2.notRun, 'dibatalkan CR-01 / CR-02', 'grey')}
  ${card('PHPUnit', '66/66', '374 assertion', 'navy')}
</div>
<h3>12.1 Perbandingan Test 1 dan Test 2</h3>
${table(['Indikator', 'Test 1', 'Test 2', 'Perubahan'], [
    ['Pass', sum1.pass, sum2.pass, `+${sum2.pass - sum1.pass}`],
    ['Fail', sum1.fail, sum2.fail, `−${sum1.fail - sum2.fail}`],
    ['Not Run', sum1.notRun, sum2.notRun, `+${sum2.notRun}`],
    ['Persentase Pass', fmtPct(sum1.pass, totalTC), fmtPct(sum2.pass, totalTC), '+4,95 poin'],
], 'num')}
<h3>12.2 Test Case yang Berubah Status</h3>
${table(['ID TC', 'Test 1', 'Test 2', 'ID FIX', 'Keterangan'], CHANGES)}
${note('<b>Tidak ada regresi:</b> seluruh 189 test case yang lulus pada Test 1 tetap lulus pada Test 2. Waktu muat dashboard 1.626 / 534 / 553 ms (&lt; 3 detik).', 'ok')}
<h3>12.3 Rekap per Modul</h3>
${table(['Modul', 'Total', 'Pass', 'Fail', 'Not Run', '% Pass'], grp(t2), 'num small')}`);

const sec13 = section(13, 'User Acceptance Testing (UAT)', `
${note('<b>Status: BELUM DILAKUKAN.</b> UAT ditunda atas keputusan pemilik proyek. Tidak ada responden, skor, atau hasil pengamatan yang dicantumkan di laporan ini. Bagian ini akan diperbarui dengan data nyata setelah UAT dilaksanakan bersama perwakilan PT Askara Mulia Sejahtera.', 'warn')}
<p><b>Test 1:</b> UAT tidak dilakukan karena pengujian awal difokuskan pada pengujian teknis internal dan identifikasi bug.</p>
<p><b>Rencana Test 2 (setelah perbaikan):</b></p>
<ol><li>Penguji menjelaskan tujuan pengujian.</li><li>Perwakilan Staff Gudang, Staff Penjualan, dan Staff Pembelian menjalankan skenario sesuai perannya dengan didampingi.</li><li>Penguji mengamati tanpa mengambil alih dan mencatat kendala serta masukan.</li><li>Pengguna mengisi kuesioner skala Likert 1–5 (1 = Sangat Tidak Setuju … 5 = Sangat Setuju).</li><li>Hasil direkap per responden (jumlah skor, skor maksimal, persentase) dan dianalisis.</li></ol>
${table(['ID UAT', 'Role', 'Tugas Pengguna (rencana)', 'Hasil Pengamatan'], [
    ['UAT-01', 'Staff Penjualan', 'Mencari produk, membuat transaksi, membatalkan transaksi, melihat riwayat & PDF', '<i>Belum dilakukan</i>'],
    ['UAT-02', 'Staff Gudang', 'Mencatat stok masuk, stock opname, koreksi nama produk/varian, migrasi Accurate', '<i>Belum dilakukan</i>'],
    ['UAT-03', 'Staff Pembelian', 'Mengelola supplier, membuat & mengirim PO, menerima barang, mengatur reorder point', '<i>Belum dilakukan</i>'],
    ['UAT-04', 'Admin', 'Mengelola produk/varian, merge varian, mengelola akun, membaca dashboard', '<i>Belum dilakukan</i>'],
])}`);

const reqTableMd = read('10_Traceability_Matrix.md').split('## 3. Keterlacakan Kebutuhan')[1].split('Catatan:')[0];
const reqRows = [...reqTableMd.matchAll(/^\| ((?:N?FR-\d+)|Migrasi) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \| ([^|]+) \| ([^|]+) \|$/gm)];
const sec14 = section(14, 'Traceability Matrix', `
<p>Keterlacakan lengkap TS → TC → Test 1 → Temuan → FIX → Test 2 (RT) → status akhir untuk 202 test case tersedia pada Lampiran A dan dokumen <code>10_Traceability_Matrix.md</code>.</p>
<div class="two">
${table(['Status akhir', 'Jumlah TC'], [['Lulus', 189], ['Lulus setelah perbaikan', 10], ['Gagal — risiko diterima', 1], ['Dibatalkan (CR-01, CR-02)', 2], ['<b>Total</b>', '<b>202</b>']], 'num')}
${table(['Kebutuhan', 'TC', 'Pass', 'Fail', 'NR', 'Status'], reqRows.map((m) => [m[1], m[3], m[4], m[5], m[6], m[8].trim() === 'Terpenuhi' ? badge('Terpenuhi', 'b-pass') : badge(m[8].trim(), 'b-minor')]), 'num small')}
</div>`);

const sec15 = section(15, 'Evaluasi Karakteristik Mutu (ISO/IEC 25010)', table(['Karakteristik', 'Bukti', 'Penilaian'], [
    ['Functional Suitability', '19 dari 20 kebutuhan terpenuhi penuh; FR-13 terpenuhi dengan catatan (TC-047, khusus SQLite); gap FR-02 ditutup oleh FIX-01', badge('Baik', 'b-pass')],
    ['Security', 'Matriks akses 4 peran + tamu lulus; aksi tulis langsung oleh peran tak berhak ditolak (403); rate limit login; akun nonaktif dikeluarkan; <code>role</code>/<code>is_active</code> tidak dapat disisipkan; route template ditutup (FIX-03)', badge('Baik', 'b-pass')],
    ['Reliability', 'Invarian stok terpenuhi untuk seluruh varian; histori tetap utuh setelah rename/merge/void; transaksi paralel tidak menghasilkan stok ganda/negatif. Catatan: pada SQLite satu permintaan paralel gagal dengan HTTP 500 (OBS-01)', badge('Baik, dengan catatan', 'b-minor')],
    ['Performance Efficiency', 'Dashboard 1.626 / 534 / 553 ms (&lt; 3 detik) pada mesin lokal; belum ada uji beban', badge('Memenuhi NFR-04 (lokal)', 'b-minor')],
]));

const sec16 = section(16, 'Kesimpulan', `<ol>
<li>SIMS Askara <b>layak secara fungsional</b> untuk tahap UAT: 199 dari 200 test case yang dieksekusi lulus (99,50%) dan seluruh kriteria keluar teknis (EX-01 s.d. EX-06, EX-08) terpenuhi.</li>
<li>Tujuan utama proyek — struktur induk-varian, koreksi nama dengan audit trail, dan penggabungan item tanpa kehilangan histori — <b>terbukti berjalan benar</b>, termasuk perhitungan harga pokok rata-rata tertimbang dan pengembalian stok ke varian tujuan merge.</li>
<li>Satu-satunya temuan Major (kelola akun, FR-02) telah dibangun dan terverifikasi. Seluruh 7 FIX terverifikasi tanpa regresi.</li>
<li>Temuan tersisa (TMN-07) bersifat khusus lingkungan SQLite dan diterima sebagai risiko.</li>
<li>Kesiapan pengguna <b>belum dapat disimpulkan</b> karena UAT belum dilaksanakan.</li>
</ol>`);

const sec17 = section(17, 'Rekomendasi', table(['No', 'Rekomendasi', 'Prioritas'], [
    ['1', 'Melaksanakan UAT bersama perwakilan Staff Gudang, Penjualan, dan Pembelian, lalu memperbarui laporan ini dengan hasil nyata', badge('Tinggi', 'b-major')],
    ['2', 'Menguji ulang skenario concurrency (TC-200 s.d. TC-202) dan pencarian wildcard (TC-047) pada lingkungan staging PostgreSQL', badge('Tinggi', 'b-major')],
    ['3', 'Menangani kegagalan transaksi paralel dengan pesan yang ramah pengguna (bukan HTTP 500) dan mengatur <code>busy_timeout</code> bila SQLite dipakai', badge('Sedang', 'b-minor')],
    ['4', 'Memperbarui dokumen Use Case (<code>M06c_UseCase</code>) sesuai CR-01 dan mempertimbangkan pengaman agar Admin terakhir tidak dapat menonaktifkan dirinya (risiko CR-02)', badge('Sedang', 'b-minor')],
    ['5', 'Menindaklanjuti 31 <i>security advisory</i> Composer pada paket yang sudah ada (<code>composer audit</code>)', badge('Sedang', 'b-minor')],
    ['6', 'Menggabungkan branch <code>qa/e2e-testing</code> ke <code>main</code> melalui Pull Request setelah ditinjau tim, dan menjalankan suite Playwright sebelum setiap rilis', badge('Rendah', 'b-trivial')],
]));

// TC-034 s.d. TC-037 gagal pada langkah yang sama dengan TC-033 (halaman kelola akun tidak ada) sehingga
// tangkapan layarnya identik; ditampilkan satu gambar yang mewakili kelimanya.
const SAME_AS_033 = ['TC-034', 'TC-035', 'TC-036', 'TC-037'];
const failShots = s1.rows
    .filter((r) => r.status === 'Fail' && !SAME_AS_033.includes(r.tc))
    .flatMap((r) => r.attachments.filter((a) => a.endsWith('.png')).map((a) => ({
        rel: a,
        caption: r.tc === 'TC-033'
            ? 'TC-033 s.d. TC-037 [AKUN-001…005] — Test 1: menu Admin hanya memuat "Tambah Akun"; halaman kelola akun tidak tersedia (tangkapan layar kelima TC identik)'
            : `${r.tc} [${r.calon}] — Test 1: ${r.title}`,
    })));
const lampA = tcRows.map((r) => [r.tc, r.ts, r.calon, r.p, badge(t1[r.tc].status, stCls(t1[r.tc].status)), FIX[r.tc] || '—', `${badge(t2[r.tc].status, stCls(t2[r.tc].status))} ${t2[r.tc].rt}`, finalStatus(r.tc)]);
const sec18 = section(18, 'Lampiran', `
<h3>Lampiran A — Matriks Test Case dan Hasil (202 TC)</h3>
${table(['ID TC', 'ID TS', 'Calon', 'Prio', 'Test 1', 'ID FIX', 'Test 2 (RT)', 'Status akhir'], lampA, 'tiny')}
<h3>Lampiran B — Screenshot Kegagalan Test 1</h3>
<p class="small">TC lapis [API] yang gagal (TC-118, TC-142, TC-143, TC-196) tidak memiliki tangkapan layar; buktinya berupa pesan assertion di <code>docs/evidence/test-1/results.json</code>. Trace Playwright setiap kegagalan disimpan lokal di <code>docs/evidence/test-1/artifacts/</code>.</p>
<div class="shots">${failShots.map((s, i) => `<figure><img src="${img(s.rel)}"><figcaption>Gambar B.${i + 1} — ${esc(s.caption)}<br><span class="path">${esc(s.rel)}</span></figcaption></figure>`).join('')}</div>
<h3>Lampiran C — Screenshot Sesudah Perbaikan (Test 2)</h3>
<div class="shots">${shots2.map((s, i) => `<figure><img src="${img(s.file)}"><figcaption>Gambar C.${i + 1} — ${esc(s.caption)}<br><span class="path">${esc(s.file)}</span></figcaption></figure>`).join('')}</div>
<h3>Lampiran D — Log</h3>
<pre>PHPUnit Test 1 (baseline): ${esc(phpunit1)}
PHPUnit Test 2 (regresi) : ${esc(phpunit2)}

Playwright Test 1: ${sum1.pass} passed, ${sum1.fail} failed, ${sum1.notRun} not run  (durasi ${Math.round(sum1.durationMs / 1000)} detik)
Playwright Test 2: ${sum2.pass} passed, ${sum2.fail} failed, ${sum2.notRun} skipped (durasi ${Math.round(sum2.durationMs / 1000)} detik)

Cuplikan storage/logs/laravel.log saat Test 2 (OBS-01):
${lockLines.map(esc).join('\n') || '(tidak ada)'}</pre>
<h3>Lampiran E — Daftar Dokumen dan Commit</h3>
${table(['Berkas / Commit', 'Isi'], [
    ['<code>docs/01</code>–<code>05</code>', 'Proposal & charter, urutan, scope, test scenario, test case'],
    ['<code>docs/06</code>, <code>07</code>, <code>08</code>', 'Laporan Test 1, tahapan perbaikan, laporan Test 2'],
    ['<code>docs/10_Traceability_Matrix.md</code>', 'Traceability matrix'],
    ['<code>docs/evidence/test-1</code>, <code>test-2</code>', 'results.json, summary, laporan HTML, screenshot, PDF ekspor, log, PHPUnit'],
    ['<code>tests/e2e/</code>, <code>playwright.config.js</code>', '19 berkas spesifikasi Playwright, helper, fixture, alat ringkasan'],
    ['<code>abc297f</code> … <code>88d08a9</code>', 'Riwayat commit lokal branch <code>qa/e2e-testing</code> (infrastruktur, Boost, FIX-01 s.d. FIX-07, laporan)'],
])}`);

// ------------------------------------------------------------------ HTML
const css = `
@page { size: A4; margin: 15mm 13mm 17mm 13mm; }
* { box-sizing: border-box; }
body { font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; color: #1e293b; font-size: 9.6pt; line-height: 1.5; margin: 0; }
h1 { font-size: 23pt; margin: 6px 0 8px; line-height: 1.2; }
h2 { font-size: 13.5pt; color: #0f1f3d; border-bottom: 2px solid #0f1f3d; padding-bottom: 4px; margin: 22px 0 10px; break-after: avoid; }
h2 .no { color: #2563eb; }
h3 { font-size: 10.8pt; color: #0f1f3d; margin: 14px 0 6px; break-after: avoid; }
h3.pb { break-before: page; }
section { break-inside: auto; }
p, li { margin: 4px 0; }
code { font-family: Consolas, "Courier New", monospace; font-size: 8.4pt; background: #eef2f7; padding: 0 3px; border-radius: 3px; }
.cover { background: #0f1f3d; color: #fff; border-radius: 10px; padding: 26px 28px; margin-bottom: 14px; }
.cover-top { color: #93b4e6; font-size: 8.6pt; letter-spacing: 1.2px; }
.cover-sub { font-size: 11pt; color: #dbe6f7; }
.cover-meta { margin-top: 10px; font-size: 8.8pt; color: #b7c7e3; }
.cards { display: flex; gap: 10px; margin: 10px 0 14px; }
.card { flex: 1; border: 1px solid #e2e8f0; border-top: 4px solid #0f1f3d; border-radius: 8px; padding: 9px 11px; background: #f8fafc; break-inside: avoid; }
.card.red { border-top-color: #dc2626; } .card.green { border-top-color: #16a34a; } .card.orange { border-top-color: #ea580c; }
.card.yellow { border-top-color: #ca8a04; } .card.grey { border-top-color: #94a3b8; } .card.navy { border-top-color: #0f1f3d; }
.card .lbl { font-size: 7.6pt; color: #64748b; text-transform: uppercase; letter-spacing: .5px; }
.card .val { font-size: 15pt; font-weight: 700; color: #0f1f3d; margin: 2px 0; }
.card .sub { font-size: 7.8pt; color: #475569; }
table { width: 100%; border-collapse: collapse; margin: 6px 0 12px; font-size: 8.6pt; }
thead { display: table-header-group; }
th { background: #0f1f3d; color: #fff; text-align: left; padding: 6px 7px; font-weight: 600; }
td { border-bottom: 1px solid #e2e8f0; padding: 5px 7px; vertical-align: top; }
tr { break-inside: avoid; }
td:first-child, th:first-child { white-space: nowrap; }
table.kv td:first-child { white-space: normal; }
tbody tr:nth-child(even) td { background: #f8fafc; }
table.kv td:first-child { width: 22%; font-weight: 600; color: #0f1f3d; }
table.num td:not(:first-child), table.num th:not(:first-child) { text-align: right; }
table.small { font-size: 7.9pt; } table.small td { padding: 4px 6px; }
table.tiny { font-size: 7.3pt; } table.tiny td { padding: 2.5px 5px; } table.tiny th { padding: 4px 5px; }
.badge { display: inline-block; padding: 1px 7px; border-radius: 10px; font-size: 7.4pt; font-weight: 700; white-space: nowrap; }
.b-crit { background: #fee2e2; color: #b91c1c; } .b-major { background: #ffedd5; color: #c2410c; }
.b-minor { background: #fef9c3; color: #a16207; } .b-trivial { background: #e2e8f0; color: #475569; }
.b-pass { background: #dcfce7; color: #15803d; } .b-fail { background: #fee2e2; color: #b91c1c; } .b-nr { background: #e2e8f0; color: #475569; }
.note { border-left: 4px solid #2563eb; background: #eff6ff; padding: 8px 11px; border-radius: 4px; margin: 8px 0 12px; break-inside: avoid; }
.note.warn { border-left-color: #ea580c; background: #fff7ed; } .note.ok { border-left-color: #16a34a; background: #f0fdf4; }
.two { display: flex; gap: 14px; } .two > table { flex: 1; }
.shots { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
figure { margin: 0; break-inside: avoid; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; }
figure img { width: 100%; border-radius: 4px; }
figcaption { font-size: 8pt; color: #334155; margin-top: 4px; } .path { color: #64748b; font-family: Consolas, monospace; font-size: 7.2pt; }
pre { background: #0f172a; color: #e2e8f0; padding: 10px; border-radius: 6px; font-size: 7.2pt; white-space: pre-wrap; word-break: break-all; }
.small { font-size: 8pt; color: #475569; }
`;

const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA</title><style>${css}</style></head><body>
${cover}${sec1}${sec2}${sec3}${sec4}${sec5}${sec6}${sec7}${sec8}${sec9}${sec10}${sec11}${sec12}${sec13}${sec14}${sec15}${sec16}${sec17}${sec18}
</body></html>`;

fs.writeFileSync(path.join(DOCS, 'report', 'laporan.html'), html);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: 'load' });
await page.pdf({
    path: path.join(DOCS, 'Laporan_Testing_Final.pdf'),
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: `<div style="width:100%;font-family:Segoe UI,Arial,sans-serif;font-size:7.5pt;color:#64748b;padding:0 13mm;display:flex;justify-content:space-between;">
      <span>PBL SIMS Askara — Laporan Testing dan Audit Sistem</span>
      <span>Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></span></div>`,
    margin: { top: '15mm', bottom: '17mm', left: '13mm', right: '13mm' },
});
await browser.close();
console.log('PDF selesai:', path.join(DOCS, 'Laporan_Testing_Final.pdf'));
