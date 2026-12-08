// Generator "LAPORAN BLACKBOX TESTING SISTEM SIMS ASKARA" (PDF).
// Laporan pendamping Laporan_Testing_Final.pdf: memuat rincian LENGKAP setiap test case
// (langkah, data uji, hasil yang diharapkan, hasil aktual Test 1 dan Test 2) beserta teknik black-box-nya.
// Seluruh isi dibaca dari dokumen docs/0x_*.md dan docs/evidence/test-{1,2}/summary.json — tidak ada hasil yang diketik ulang.
// Pemakaian (dari folder proyek): node docs/report/build-blackbox-report.mjs
// Keluaran: docs/report/laporan-blackbox.html dan docs/Laporan_Blackbox_Testing.pdf
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOCS = path.join(ROOT, 'docs');
const read = (f) => fs.readFileSync(path.join(DOCS, f), 'utf8');
const json = (f) => JSON.parse(read(f));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const md = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
const img = (rel) => `data:image/png;base64,${fs.readFileSync(path.join(ROOT, rel)).toString('base64')}`;
const pct = (n, t) => (t ? `${((n / t) * 100).toFixed(1).replace('.', ',')}%` : '—');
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
// Peta integrasi antar modul (dokumen 04): calon scenario → aliran modul yang dibuktikan
const INTEG = {};
for (const c of tsLines.filter((x) => x.length === 4)) for (const k of c[1].split(',')) INTEG[k.trim()] = `${c[2]} — ${c[3]}`;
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
    must(A1[t.tc].status === r1[t.tc].status, `status Test 1 ${t.tc} dokumen (${A1[t.tc].status}) ≠ eksekusi (${r1[t.tc].status})`);
    must(A2[t.tc].status === r2[t.tc].status, `status Test 2 ${t.tc} dokumen (${A2[t.tc].status}) ≠ eksekusi (${r2[t.tc].status})`);
}

// Ketergantungan antar TC (dokumen 05 §3.3)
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
const PK = { 'TC-047': 'PK-03 (perilaku pencarian khusus SQLite)', 'TC-184': 'PK-04 (data Test sudah terbentuk, tidak ada proses berat lain)' };
for (let i = 146; i <= 150; i++) PK[`TC-${i}`] = 'PK-01 (penerima email diambil dari tabel pengguna)';
for (let i = 200; i <= 202; i++) PK[`TC-${i}`] = 'PK-02 (dua instance server tambahan pada port 8011 dan 8012)';

// ------------------------------------------------------------------ teknik black-box per test case
const TEK = {
    UC: { nama: 'Use Case / Scenario Testing', arti: 'Menjalankan alur kerja pengguna dari awal sampai akhir sesuai Use Case, lalu memeriksa keluaran yang tampak (pesan, halaman, dokumen) dan efeknya.' },
    EP: { nama: 'Equivalence Partitioning', arti: 'Masukan dibagi menjadi kelas valid dan tidak valid (mis. email terdaftar/tidak terdaftar, varian aktif/nonaktif); satu wakil tiap kelas diuji.' },
    BVA: { nama: 'Boundary Value Analysis', arti: 'Menguji nilai tepat di batas dan di sebelah batas (mis. 7 dan 8 karakter, jumlah 0 dan 1, 1.000.000 dan 1.000.001).' },
    DT: { nama: 'Decision Table Testing', arti: 'Menguji kombinasi kondisi terhadap aksi yang diharapkan (mis. peran × halaman, ada/tidak ada riwayat transaksi × boleh/tidak dihapus).' },
    ST: { nama: 'State Transition Testing', arti: 'Menguji perpindahan status yang sah dan yang dilarang (mis. PO Draft → Dikirim → Diterima Sebagian; transaksi yang sudah batal tidak dapat dibatalkan lagi).' },
    EG: { nama: 'Error Guessing', arti: 'Menguji kesalahan yang diperkirakan dari pengalaman: penyisipan field terlarang, karakter khusus, permintaan ganda bersamaan, metode HTTP yang salah.' },
    NF: { nama: 'Uji Non-Fungsional (Kinerja)', arti: 'Mengukur waktu muat halaman dari sisi pengguna tanpa melihat isi kode.' },
    GB: { nama: 'Pemeriksaan Konsistensi Data (grey-box)', arti: 'Pemeriksaan pendukung langsung ke basis data uji setelah seluruh pengujian; bukan black-box murni.' },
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
    [58, 'SC-11', 'Daftar dan Riwayat Stok'], [60, 'SC-12', 'Reorder Point'], [63, 'SC-13', 'Notifikasi Stok'], [66, 'SC-14', 'Koreksi Nama (Rename)'], [70, 'SC-15', 'Penggabungan Varian (Merge)'],
    [75, 'SC-16', 'Migrasi Data Accurate'], [78, 'SC-17', 'Dashboard'], [83, 'SC-18', 'Ekspor PDF'], [86, 'SC-19–21', 'Profil, Bahasa, dan Route Template'], [89, 'SC-22', 'Integrasi Lintas Modul'], [92, 'SC-23', 'Transaksi Bersamaan'],
];
const scOf = (ts) => SC.find(([max]) => Number(ts.slice(3)) <= max);

const FIXMAP = { 'TC-033': 'FIX-01', 'TC-034': 'FIX-01', 'TC-035': 'FIX-01', 'TC-036': 'FIX-01', 'TC-103': 'FIX-02', 'TC-196': 'FIX-03', 'TC-037': 'FIX-04', 'TC-167': 'FIX-04', 'TC-001': 'FIX-05', 'TC-118': 'FIX-06', 'TC-142': 'FIX-07', 'TC-143': 'FIX-07' };

// ------------------------------------------------------------------ pemformatan langkah dan data
const HELP = {
    'H-02': 'buat produk oleh Admin', 'H-03': 'buat varian oleh Admin', 'H-04': 'stok masuk tanpa PO oleh Staff Gudang', 'H-05': 'buat supplier oleh Staff Pembelian',
    'H-06': 'buat PO lalu kirim oleh Staff Pembelian', 'H-07': 'terima barang dari PO oleh Staff Gudang', 'H-08': 'penjualan oleh Staff Penjualan', 'H-12': 'ekstraksi teks PDF',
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
    return ['UI', 'API', 'DB', 'DB-SET', 'LOG'].filter((x) => set.has(x)).join(' + ') || 'API';
};

// ------------------------------------------------------------------ komponen
const badge = (txt, cls) => `<span class="badge ${cls}">${esc(txt)}</span>`;
const stCls = (s) => (s === 'Pass' ? 'b-pass' : s === 'Fail' ? 'b-fail' : 'b-nr');
const sevCls = { Critical: 'b-crit', Major: 'b-major', Minor: 'b-minor', Trivial: 'b-trivial' };
const table = (head, rows, cls = '') => `<table class="${cls}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const section = (no, title, body) => `<section><h2><span class="no">${no}.</span> ${esc(title)}</h2>${body}</section>`;
const card = (label, value, sub, accent) => `<div class="card ${accent}"><div class="lbl">${esc(label)}</div><div class="val">${value}</div><div class="sub">${esc(sub)}</div></div>`;
const note = (html, cls = 'info') => `<div class="note ${cls}">${html}</div>`;
const failTek = Object.entries(SPEC).map(([k, list]) => [TEK[k].nama, list.filter((x) => r1[TC[x - 1].tc].status === 'Fail').length]).filter(([, c]) => c > 0).map(([nm, c]) => `${nm} (${c})`).join(', ');
must(!/Equivalence|Decision/.test(failTek), 'kalimat kesimpulan tentang EP/DT tidak lagi benar');

const total = TC.length;
const sum1 = s1.summary;
const sum2 = s2.summary;
const count = (list, res) => {
    const o = { pass: 0, fail: 0, nr: 0 };
    for (const t of list) o[res[t.tc].status === 'Pass' ? 'pass' : res[t.tc].status === 'Fail' ? 'fail' : 'nr']++;
    return o;
};

// ------------------------------------------------------------------ isi
const cover = `
<div class="cover">
  <div class="cover-top">PT ASKARA MULIA SEJAHTERA • PROJECT-BASED LEARNING • SOFTWARE QUALITY ASSURANCE</div>
  <h1>LAPORAN BLACKBOX TESTING SISTEM SIMS ASKARA</h1>
  <div class="cover-sub">Sistem Informasi Manajemen Stok dan Penjualan PT Askara Mulia Sejahtera</div>
  <div class="cover-meta">Rincian lengkap ${total} test case • Teknik black-box • Hasil aktual Test 1 dan Test 2 • Laporan pendamping "Laporan Testing dan Audit Sistem SIMS Askara"</div>
</div>
<div class="cards">
  ${card('Test case', `${total}`, '92 test scenario • 21 kelompok modul', 'navy')}
  ${card('Test 1', `${sum1.pass}/${total} Pass`, `${sum1.fail} Fail • ${sum1.notRun} Not Run`, 'red')}
  ${card('Test 2', `${sum2.pass}/${total} Pass`, `${sum2.fail} Fail • ${sum2.notRun} Not Run`, 'green')}
  ${card('Teknik', '6 teknik', '+ uji kinerja dan 1 pemeriksaan data', 'orange')}
</div>
${table(['Atribut', 'Keterangan'], [
    ['Nama proyek', 'Pengembangan Sistem Informasi Manajemen Stok dan Penjualan untuk Meningkatkan Akurasi dan Konsistensi Data Produk pada PT Askara Mulia Sejahtera'],
    ['Penyusun', 'Kelompok 5 SIB-3G — Andrian Sheva Azhar Faizal, Anindya Naura Putri Azzahra (PM), Muchammad Nabil Haykal Widarto, Nafilah Firyal Hana, Narendra Daniswara Alamsyah'],
    ['Institusi', 'Jurusan Teknologi Informasi, D4 Sistem Informasi Bisnis, Politeknik Negeri Malang'],
    ['Tanggal pengujian', '6 Desember 2026 (Test 1: 17.37–17.53 WIB; Test 2: 19.34–19.53 WIB)'],
    ['Versi kode diuji', '<code>main@fce5a1d</code> (Test 1) → branch <code>qa/e2e-testing</code> <code>2ea3426</code> (Test 2, setelah FIX-01 s.d. FIX-07)'],
    ['Alat uji', '<code>@playwright/test</code> 1.56.1 (peramban Chromium), Node 24.21.0'],
    ['Lingkungan', 'Aplikasi Laravel 13 pada <code>http://127.0.0.1:8010</code>, basis data uji SQLite (<code>APP_ENV=e2e</code>). Basis data produksi tidak disentuh'],
    ['Status UAT', badge('BELUM DILAKUKAN', 'b-nr') + ' — tidak termasuk dalam laporan ini'],
], 'kv')}
${note('<b>Prinsip laporan.</b> Rancangan test case (langkah, data uji, hasil yang diharapkan) dikutip dari <code>docs/05_Test_Case.md</code>; hasil aktual dikutip dari <code>docs/06_Laporan_Test_1.md</code> dan <code>docs/08_Laporan_Test_2.md</code>; status Pass/Fail dicocokkan otomatis dengan berkas hasil eksekusi Playwright. Tidak ada hasil, bukti, atau angka yang dikarang.')}`;

const sec1 = section(1, 'Pendahuluan', `
<h3>1.1 Tujuan</h3>
<p>Laporan ini mendokumentasikan pengujian <b>black-box</b> terhadap SIMS Askara: sistem diperlakukan sebagai kotak tertutup, penguji memberi masukan melalui antarmuka pengguna atau permintaan HTTP lalu membandingkan keluaran yang tampak dengan hasil yang diharapkan menurut kebutuhan (FR-01 s.d. FR-16, NFR-02 s.d. NFR-04). Setiap test case ditulis lengkap agar dapat diulang oleh penguji lain.</p>
<h3>1.2 Hubungan dengan Laporan Utama</h3>
<p>Laporan utama (<code>Laporan_Testing_Final.pdf</code>) memuat proposal, scope, daftar scenario, temuan, perbaikan, dan traceability secara ringkas. Laporan ini memakai <b>test case dan hasil eksekusi yang sama</b>, tetapi menyajikan setiap test case secara rinci beserta teknik black-box yang melandasinya. Tidak ada eksekusi baru yang dilakukan untuk laporan ini.</p>
<h3>1.3 Akun Uji</h3>
<p>Kata sandi seluruh akun: <code>password123</code>. Akun dibuat oleh <code>database/seeders/E2eSeeder.php</code> dan hanya ada di basis data uji.</p>
${table(['Email', 'Peran', 'Status', 'Dipakai untuk'], [
    ['admin@test.com', 'Admin', 'Aktif', 'Umum'], ['gudang@test.com', 'Staff Gudang', 'Aktif', 'Umum'], ['penjualan@test.com', 'Staff Penjualan', 'Aktif', 'Umum'], ['pembelian@test.com', 'Staff Pembelian', 'Aktif', 'Umum'],
    ['nonaktif@test.com', 'Staff Gudang', 'Nonaktif', 'TC-008, TC-147'], ['ratelimit@test.com', 'Staff Gudang', 'Aktif', 'TC-007 (pembatasan percobaan login)'],
    ['korban@test.com', 'Staff Gudang', 'Aktif', 'TC-009 (dinonaktifkan di tengah sesi)'], ['profil@test.com', 'Staff Penjualan', 'Aktif', 'TC-191 s.d. TC-193'], ['akun-ubah@test.com', 'Staff Penjualan', 'Aktif', 'TC-034 s.d. TC-036'],
])}
<h3>1.4 Prasyarat Umum Setiap Test Case</h3>
<ul>
<li>Basis data uji di-reset (<code>migrate:fresh</code> + <code>E2eSeeder</code>) sebelum setiap run penuh.</li>
<li>Test case yang mengubah stok, harga, atau status membuat datanya sendiri dengan prefiks nomor test case (mis. produk <code>TC104 Produk</code>, SKU <code>TC104-A</code>) sehingga tidak saling memengaruhi.</li>
<li>Bila sebuah test case memerlukan data dari test case lain atau konfigurasi khusus, hal itu ditulis pada baris <b>Prasyarat khusus</b> di blok test case tersebut.</li>
<li>Data prasyarat dibuat <b>melalui aplikasi</b> (formulir/endpoint yang sama dengan pengguna), bukan disisipkan langsung ke basis data. Pengecualian ditandai <b>[DB-SET]</b> pada langkah.</li>
</ul>`);

const tekRows = Object.entries(SPEC).map(([k, list]) => {
    const l = list.map((n) => TC[n - 1]);
    const a = count(l, r1);
    const b = count(l, r2);
    return [`<b>${TEK[k].nama}</b> (${k})`, TEK[k].arti, list.length, a.pass, a.fail, b.pass, b.fail, b.nr];
});
const sec2 = section(2, 'Metode Black-Box Testing', `
<h3>2.1 Cara Pengujian Dilakukan</h3>
${table(['Lapis', 'Arti', 'Sifat'], [
    ['<b>[UI]</b>', 'Playwright mengendalikan peramban Chromium: membuka halaman, mengisi formulir, menekan tombol, membaca pesan dan tabel di layar', 'Black-box'],
    ['<b>[API]</b>', 'Permintaan HTTP langsung ke aplikasi dengan sesi login dan token CSRF yang sah, untuk masukan yang tidak dapat dibuat dari formulir (mis. jumlah 0, peran di luar daftar, field sisipan). Yang diperiksa tetap respons aplikasi', 'Black-box'],
    ['<b>[LOG]</b>', 'Membaca email notifikasi yang ditulis aplikasi ke berkas log (pengganti kotak masuk email)', 'Black-box (keluaran sistem)'],
    ['<b>[DB]</b>', 'Kueri <b>baca-saja</b> ke basis data uji untuk memastikan efek samping (stok, log pergerakan, status)', 'Pendukung (grey-box)'],
    ['<b>[DB-SET]</b>', 'Mengubah satu kolom di basis data uji untuk membentuk kondisi yang tidak memiliki antarmuka', 'Pendukung (grey-box)'],
])}
${note('<b>Catatan kejujuran metode.</b> Masukan dan keluaran utama setiap test case diamati dari luar sistem (black-box). Namun dua hal membuat sebagian pengujian bersifat <i>grey-box</i>: (1) teks pesan pada kolom Hasil yang Diharapkan diambil dari kode sumber agar pembandingannya persis, dan (2) sebagian test case menambahkan pemeriksaan [DB] untuk membuktikan stok dan log benar-benar berubah. TC-199 seluruhnya berupa pemeriksaan basis data.', 'warn')}
<h3>2.2 Teknik yang Dipakai dan Hasilnya</h3>
<p>Setiap test case diberi satu teknik utama. Pengelompokan ini dilakukan pada saat penyusunan laporan berdasarkan isi langkah dan data uji masing-masing test case.</p>
${table(['Teknik', 'Penjelasan', 'TC', 'T1 Pass', 'T1 Fail', 'T2 Pass', 'T2 Fail', 'T2 NR'], tekRows.concat([['<b>Total</b>', '', `<b>${total}</b>`, `<b>${sum1.pass}</b>`, `<b>${sum1.fail}</b>`, `<b>${sum2.pass}</b>`, `<b>${sum2.fail}</b>`, `<b>${sum2.notRun}</b>`]]), 'small numtail')}
<h3>2.3 Kriteria Pass dan Fail</h3>
<ul>
<li><b>Pass</b> — seluruh butir pada Hasil yang Diharapkan terpenuhi.</li>
<li><b>Fail</b> — sedikitnya satu butir tidak terpenuhi; hasil aktual dan tingkat keparahan dicatat.</li>
<li><b>Not Run</b> — tidak dieksekusi, disertai alasan (pada Test 2: kebutuhan dibatalkan oleh <i>change request</i>).</li>
</ul>
<p>Langkah dan Hasil yang Diharapkan <b>tidak diubah</b> antara Test 1 dan Test 2.</p>`);

const y = badge('200', 'b-pass');
const n = badge('403', 'b-fail');
const d = '<span class="mut">—</span>';
const sec3 = section(3, 'Rancangan Uji per Teknik', `
<h3>3.1 Boundary Value Analysis — Batas yang Diuji</h3>
${table(['Masukan', 'Aturan', 'Nilai uji', 'Hasil yang diharapkan', 'TC'], [
    ['Percobaan login gagal', 'Maks. 5 per menit', 'Percobaan ke-5 (salah) → ke-6 (benar)', 'Ke-6 ditolak "Terlalu banyak percobaan login…"', 'TC-007'],
    ['Panjang kata sandi akun baru', 'Min. 8 karakter', '7 karakter | 8 karakter', 'Ditolak | diterima', 'TC-016'],
    ['Panjang nama produk', 'Maks. 255 karakter', '255 | 256', 'Diterima | ditolak', 'TC-041'],
    ['Harga jual varian', '≥ 0', '−1', 'Ditolak', 'TC-052'],
    ['Reorder point varian', 'Bilangan bulat ≥ 0', '−1 | 2,5', 'Keduanya ditolak', 'TC-053'],
    ['Jumlah baris PO', 'Min. 1 varian', '0 baris', 'Ditolak', 'TC-072'],
    ['Jumlah pesanan PO', 'Min. 1', '0 | 1', 'Ditolak | diterima', 'TC-074'],
    ['Harga beli PO', '≥ 0', '−1', 'Ditolak', 'TC-075'],
    ['Estimasi tiba PO', '≥ tanggal PO', 'Tanggal PO − 1 hari', 'Ditolak', 'TC-076'],
    ['Jumlah diterima vs sisa PO', 'Lebih dari sisa wajib catatan', 'Sisa 5, terima 7 tanpa catatan | dengan catatan', 'Ditolak | diterima', 'TC-091'],
    ['Jumlah baris stok masuk', 'Min. 1 varian', '0 baris', 'Ditolak', 'TC-094'],
    ['Jumlah diterima', 'Min. 1', '0 | 1', 'Ditolak | diterima', 'TC-095'],
    ['Jumlah jual vs stok', '≤ stok', 'Stok 2 jual 3 | stok 5 jual 5', 'Ditolak | diterima, stok 0', 'TC-106, TC-111'],
    ['Uang diterima', '≥ total', 'Total 13.700, bayar 13.000', 'Ditolak', 'TC-107'],
    ['Keranjang penjualan', 'Min. 1 item', '0 item', 'Ditolak', 'TC-108'],
    ['Kuantitas jual', 'Min. 1', '0', 'Ditolak', 'TC-109'],
    ['Alasan pembatalan penjualan', 'Min. 5 karakter', '4 | 5 karakter', 'Ditolak | diterima', 'TC-117'],
    ['Hasil hitung opname', '≥ 0', '−1', 'Ditolak', 'TC-128'],
    ['Reorder point (halaman Reorder)', 'Bilangan bulat 0 s.d. 1.000.000', '−1 | 2,5 | 1.000.000 | 1.000.001', 'Ditolak | ditolak | diterima | ditolak', 'TC-142, TC-143'],
    ['Stok terhadap reorder point', 'Notifikasi saat stok ≤ batas', 'Batas 5, stok 6 → 5', 'Email "[Perlu Reorder]" terkirim', 'TC-148'],
    ['Jumlah varian untuk merge', 'Min. 2 varian', '1 varian', 'Halaman merge ditolak', 'TC-166'],
    ['Rentang tanggal dashboard', 'Akhir ≥ mulai; maks. 90 hari', 'Akhir < mulai | 91 hari | 90 hari', 'Ditolak | ditolak | diterima', 'TC-183'],
], 'small')}
<h3>3.2 Decision Table — Hak Akses Halaman per Peran</h3>
<p>Diuji oleh TC-020 (Staff Penjualan), TC-021 (Staff Gudang), TC-022 (Staff Pembelian), TC-023 (Admin), dan TC-024 (tamu). Tanda "—" berarti kombinasi tersebut tidak termasuk data uji test case yang bersangkutan.</p>
${table(['Halaman', 'Staff Penjualan', 'Staff Gudang', 'Staff Pembelian', 'Admin', 'Tamu'], [
    ['<code>/</code>, <code>/profile</code>, <code>/products</code>, <code>/stock</code>, <code>/stock/history</code>, <code>/reorder</code>, <code>/stock/opname</code>', y, y, y, y, badge('302 → login', 'b-nr')],
    ['<code>/sales</code>', y, n, n, y, badge('302 → login', 'b-nr')],
    ['<code>/sales/history</code>', y, n, d, y, badge('302 → login', 'b-nr')],
    ['<code>/stock/incoming</code>, <code>/goods-receipts</code>', n, y, y, y, badge('302 → login', 'b-nr')],
    ['<code>/purchase-orders</code>, <code>/suppliers</code>', n, n, y, y, badge('302 → login', 'b-nr')],
    ['<code>/purchase-orders/create</code>', n, d, y, y, badge('302 → login', 'b-nr')],
    ['<code>/stock/opname/create</code>, <code>/accurate-migration</code>', n, y, n, y, badge('302 → login', 'b-nr')],
    ['<code>/products/create</code>, <code>/signup</code>', n, n, n, y, badge('302 → login', 'b-nr')],
], 'small')}
<p>Aksi tulis oleh peran yang tidak berhak juga diuji langsung: ubah reorder point oleh Staff Penjualan (TC-029), hapus produk oleh Staff Gudang (TC-030), rename oleh Staff Pembelian (TC-031), batal penerimaan oleh Staff Penjualan (TC-032), tambah akun oleh staf (TC-019) — seluruhnya diharapkan 403 tanpa perubahan data.</p>
<h3>3.3 State Transition — Perpindahan Status yang Diuji</h3>
${table(['Objek', 'Dari', 'Aksi', 'Hasil yang diharapkan', 'TC'], [
    ['Akun', 'Aktif', 'Dinonaktifkan', 'Nonaktif; sesi berjalan diakhiri; login ditolak', 'TC-009, TC-035'],
    ['Akun', 'Nonaktif', 'Diaktifkan kembali', 'Aktif; login berhasil', 'TC-036'],
    ['Supplier', 'Aktif (ada PO terbuka)', 'Dinonaktifkan', '<b>Ditolak</b>', 'TC-065'],
    ['Supplier', 'Aktif', 'Dinonaktifkan', 'Nonaktif; hilang dari pilihan PO dan stok masuk', 'TC-066, TC-067'],
    ['Supplier', 'Nonaktif', 'Diaktifkan kembali', 'Aktif', 'TC-068'],
    ['Purchase Order', 'Draft', 'Kirim', 'Dikirim', 'TC-078'],
    ['Purchase Order', 'Draft (varian nonaktif)', 'Kirim', '<b>Ditolak</b>, tetap Draft', 'TC-079'],
    ['Purchase Order', 'Dikirim', 'Ubah / hapus', '<b>Ditolak</b>', 'TC-080, TC-081'],
    ['Purchase Order', 'Draft', 'Hapus', 'Terhapus', 'TC-081'],
    ['Purchase Order', 'Dikirim', 'Batalkan', 'Dibatalkan', 'TC-082'],
    ['Purchase Order', 'Dikirim', 'Terima sebagian / terima sisa', 'Diterima Sebagian → Diterima', 'TC-088, TC-089'],
    ['Purchase Order', 'Diterima Sebagian', 'Batalkan', '<b>Ditolak</b>', 'TC-083'],
    ['Purchase Order', 'Diterima Sebagian', 'Tutup', 'Ditutup Sebagian', 'TC-084'],
    ['Purchase Order', 'Dikirim', 'Tutup', '<b>Ditolak</b>', 'TC-084'],
    ['Purchase Order', 'Draft / Dibatalkan / Ditutup', 'Terima barang', '<b>Ditolak</b>', 'TC-093'],
    ['Purchase Order', 'Diterima', 'Penerimaannya dibatalkan', 'Kembali Dikirim', 'TC-099'],
    ['Penerimaan', 'Posted', 'Batalkan dengan alasan', 'Voided; stok dikembalikan', 'TC-097'],
    ['Penerimaan', 'Voided', 'Batalkan lagi', '<b>Ditolak</b>', 'TC-100'],
    ['Penerimaan', 'Posted (PO sudah ditutup)', 'Batalkan', '<b>Ditolak</b>', 'TC-102'],
    ['Penjualan', 'Selesai', 'Batalkan dengan alasan', 'Dibatalkan; stok dikembalikan', 'TC-116, TC-120'],
    ['Penjualan', 'Dibatalkan', 'Batalkan lagi', '<b>Ditolak</b>', 'TC-118'],
    ['Opname', 'Draft', 'Hapus', 'Terhapus', 'TC-123'],
    ['Opname', 'Selesai', 'Ubah / hapus', '<b>Ditolak</b>', 'TC-129'],
    ['Varian', 'Hasil merge (sumber)', 'Hapus / ubah / rename', '<b>Ditolak</b>', 'TC-059, TC-060, TC-157'],
    ['Varian', 'Tidak Aktif', 'Dijadikan tujuan merge', '<b>Ditolak</b>', 'TC-165'],
    ['Produk', 'Aktif', 'Dijadikan Tidak Aktif', 'Variannya hilang dari penjualan, stok, stok masuk, PO', 'TC-043'],
    ['Item Accurate', 'Belum dipetakan', 'Petakan → verifikasi', 'Dipetakan → Terverifikasi', 'TC-174'],
    ['Item Accurate', 'Dipetakan', 'Batalkan pemetaan', 'Belum dipetakan', 'TC-175'],
    ['Item Accurate', 'Terverifikasi / Ditolak', 'Buka kembali (Admin)', 'Menunggu verifikasi / belum dipetakan', 'TC-177'],
    ['Item Accurate', 'Dipetakan (varian jadi nonaktif)', 'Verifikasi', '<b>Ditolak</b> / dilewati', 'TC-180'],
], 'small')}`);

// ringkasan per modul
const modRows = SC.map(([, id, nama]) => {
    const l = TC.filter((t) => scOf(t.ts)[1] === id);
    const a = count(l, r1);
    const b = count(l, r2);
    return [`${id} ${nama}`, `${l[0].tc} – ${l[l.length - 1].tc}`, l.length, a.pass, a.fail, b.pass, b.fail, b.nr];
});
const sec4 = section(4, 'Ringkasan Hasil', `
<div class="cards">
  ${card('Test 1 — Pass', sum1.pass, pct(sum1.pass, total), 'green')}
  ${card('Test 1 — Fail', sum1.fail, pct(sum1.fail, total), 'red')}
  ${card('Test 2 — Pass', sum2.pass, pct(sum2.pass, total), 'green')}
  ${card('Test 2 — Fail / Not Run', `${sum2.fail} / ${sum2.notRun}`, 'TC-047; TC-037, TC-167', 'grey')}
</div>
${table(['Modul', 'Rentang TC', 'TC', 'T1 Pass', 'T1 Fail', 'T2 Pass', 'T2 Fail', 'T2 NR'], modRows.concat([['<b>Total</b>', '', `<b>${total}</b>`, `<b>${sum1.pass}</b>`, `<b>${sum1.fail}</b>`, `<b>${sum2.pass}</b>`, `<b>${sum2.fail}</b>`, `<b>${sum2.notRun}</b>`]]), 'small numtail')}
${note('Seluruh 189 test case yang lulus pada Test 1 tetap lulus pada Test 2 (tidak ada regresi). 10 test case berubah dari Fail menjadi Pass setelah perbaikan, 2 test case dibatalkan oleh <i>change request</i>, dan 1 test case (TC-047) tetap Fail sebagai risiko yang diterima.', 'ok')}`);

// rincian test case
function blokTC(t) {
    const a1 = A1[t.tc];
    const a2 = A2[t.tc];
    const k = tekOf[num(t.tc)];
    const k2 = TEK2[num(t.tc)];
    const ts = TS[t.ts];
    const c = CALON[t.calon] || { desk: r1[t.tc].title, kat: '—', risk: '—' };
    const pra = [DEP[t.tc] ? `Data hasil ${esc(DEP[t.tc])}` : '', PK[t.tc] || ''].filter(Boolean).join('; ');
    const sev = a1.sev && a1.sev !== '—' ? ` ${badge(a1.sev, sevCls[a1.sev] || 'b-trivial')}` : '';
    const bukti1 = a1.status === 'Fail' ? md(a1.bukti) : '<code>docs/evidence/test-1/results.json</code>';
    return `<div class="tc">
<div class="tc-h"><span class="id">${t.tc}</span><span class="ttl">${md(c.desk)}</span><span class="st">${badge(`T1 ${a1.status}`, stCls(a1.status))} ${badge(`T2 ${a2.status}`, stCls(a2.status))}</span></div>
<table class="tcm"><tbody>
<tr><th>Skenario</th><td colspan="3"><b>${t.ts}</b> (${t.calon}) — ${md(ts.desk)}</td></tr>
<tr><th>Teknik black-box</th><td>${esc(TEK[k].nama)}${k2 ? ` + ${esc(TEK[k2].nama)}` : ''}</td><th>Jenis uji</th><td>${md(jenis(c.kat))} • ${t.prio} • risiko ${md(c.risk)}</td></tr>
<tr><th>Kebutuhan</th><td>${md(ts.fr)}</td><th>Lapis</th><td>${esc(lapis(t))}</td></tr>
${INTEG[t.calon] ? `<tr><th>Integrasi modul</th><td colspan="3">${md(INTEG[t.calon])}</td></tr>` : ''}
${pra ? `<tr><th>Prasyarat khusus</th><td colspan="3">${pra}</td></tr>` : ''}
<tr><th>Langkah pengujian</th><td colspan="3">${langkah(t.langkah)}</td></tr>
<tr><th>Data uji</th><td colspan="3">${md(jelas(t.data))}</td></tr>
<tr><th>Hasil yang diharapkan</th><td colspan="3">${md(t.harap)}</td></tr>
<tr><th>Hasil aktual Test 1</th><td colspan="3">${badge(a1.status, stCls(a1.status))}${sev} ${md(a1.aktual)}<div class="ev">Bukti: ${bukti1} • durasi ${(r1[t.tc].durationMs / 1000).toFixed(1).replace('.', ',')} dtk</div></td></tr>
<tr><th>Hasil aktual Test 2</th><td colspan="3">${badge(a2.status, stCls(a2.status))} ${md(a2.aktual)}<div class="ev">${a2.rt}${FIXMAP[t.tc] ? ` • ${FIXMAP[t.tc]}` : ''} • ${md(a2.ket)} • Bukti: <code>docs/evidence/test-2/results.json</code>${a2.status === 'Not Run' ? '' : ` • durasi ${(r2[t.tc].durationMs / 1000).toFixed(1).replace('.', ',')} dtk`}</div></td></tr>
</tbody></table></div>`;
}
const sec5 = `<section><h2><span class="no">5.</span> Rincian Test Case</h2>
<p>Setiap blok memuat satu test case. Lencana di kanan atas menunjukkan status pada Test 1 (T1) dan Test 2 (T2). "Sesuai Hasil yang Diharapkan" berarti seluruh butir pada baris Hasil yang Diharapkan terpenuhi saat dieksekusi.</p>
${SC.map(([, id, nama], i) => {
    const l = TC.filter((t) => scOf(t.ts)[1] === id);
    const b = count(l, r2);
    return `<h3 class="mod">5.${i + 1} ${esc(id)} ${esc(nama)} <span class="modsub">${l[0].tc} s.d. ${l[l.length - 1].tc} • ${l.length} test case • Test 2: ${b.pass} Pass, ${b.fail} Fail, ${b.nr} Not Run</span></h3>${l.map(blokTC).join('')}`;
}).join('')}</section>`;

const sec6 = section(6, 'Temuan dan Perbaikan', `
<p>Tidak ada temuan Critical. Rincian sebab dan perubahan kode ada di <code>docs/07_Tahapan_Perbaikan.md</code>.</p>
${table(['ID', 'Temuan (Test 1)', 'Severity', 'TC', 'Penyelesaian', 'Test 2'], [
    ['TMN-01', 'Tidak ada fitur daftar, ubah, nonaktifkan, aktifkan kembali akun (gap FR-02)', badge('Major', 'b-major'), 'TC-033 s.d. TC-036', 'FIX-01 — modul Daftar Akun', badge('Pass', 'b-pass')],
    ['TMN-01', 'Pengaman Admin menonaktifkan akun sendiri tidak dapat diuji', badge('Minor', 'b-minor'), 'TC-037', 'FIX-04 — CR-02: bukan kebutuhan', badge('Not Run', 'b-nr')],
    ['TMN-02', 'Staff Gudang tidak dapat mengajukan merge (gap FR-06)', badge('Minor', 'b-minor'), 'TC-167', 'FIX-04 — CR-01: merge dilakukan Admin', badge('Not Run', 'b-nr')],
    ['TMN-05', 'Nomor PO tidak tampil di detail penerimaan bagi Staff Gudang', badge('Minor', 'b-minor'), 'TC-103', 'FIX-02', badge('Pass', 'b-pass')],
    ['TMN-06', '13 route template terbuka bagi semua pengguna login', badge('Minor', 'b-minor'), 'TC-196', 'FIX-03 — route dihapus', badge('Pass', 'b-pass')],
    ['TMN-07', 'Pencarian <code>%</code> / <code>_</code> menampilkan seluruh produk (khusus SQLite)', badge('Minor', 'b-minor'), 'TC-047', 'Tidak diperbaiki — risiko diterima', badge('Fail', 'b-fail')],
    ['TMN-08', 'Pesan galat server tidak tampil saat pembatalan ulang dan reorder point (data tetap benar)', badge('Trivial', 'b-trivial'), 'TC-118, TC-142, TC-143', 'FIX-06, FIX-07', badge('Pass', 'b-pass')],
    ['TMN-09', 'Pesan "Berhasil login." tidak tampil di dashboard', badge('Trivial', 'b-trivial'), 'TC-001', 'FIX-05', badge('Pass', 'b-pass')],
])}
${note('<b>Observasi OBS-01 (bukan kegagalan).</b> Pada TC-201, salah satu dari dua permintaan pembatalan yang dikirim bersamaan mendapat HTTP 500 <code>database is locked</code> pada SQLite. Data akhir tetap benar sehingga test case Pass, namun skenario ini perlu diuji ulang pada PostgreSQL.', 'warn')}`);

const failShots = s1.rows.filter((r) => r.status === 'Fail' && !['TC-034', 'TC-035', 'TC-036', 'TC-037'].includes(r.tc)).flatMap((r) => r.attachments.filter((a) => a.endsWith('.png')).map((a) => ({ rel: a, caption: r.tc === 'TC-033' ? 'TC-033 s.d. TC-037 — Test 1: halaman kelola akun tidak tersedia (tangkapan layar kelima TC identik)' : `${r.tc} — Test 1: ${r.title}` })));
const shots2 = json('evidence/test-2/screenshots/index.json').shots;
const sec7 = section(7, 'Bukti Tangkapan Layar', `
<p class="small">Tangkapan layar otomatis hanya dibuat Playwright ketika test case lapis [UI] gagal. Test case yang lulus dan test case lapis [API] dibuktikan oleh <code>results.json</code> dan laporan HTML Playwright pada <code>docs/evidence/test-1/report</code> dan <code>docs/evidence/test-2/report</code>.</p>
<h3>7.1 Kegagalan pada Test 1</h3>
<div class="shots">${failShots.map((s, i) => `<figure><img src="${img(s.rel)}"><figcaption>Gambar 7.${i + 1} — ${esc(s.caption)}</figcaption></figure>`).join('')}</div>
<h3>7.2 Sesudah Perbaikan (Test 2)</h3>
<div class="shots">${shots2.map((s, i) => `<figure><img src="${img(s.file)}"><figcaption>Gambar 7.${failShots.length + i + 1} — ${esc(s.caption)}</figcaption></figure>`).join('')}</div>`);

const sec8 = section(8, 'Kesimpulan', `<ol>
<li>Dari ${total} test case black-box, <b>${sum2.pass} lulus</b> pada Test 2 (${pct(sum2.pass, total - sum2.notRun)} dari ${total - sum2.notRun} yang dieksekusi), ${sum2.fail} gagal dengan risiko diterima, dan ${sum2.notRun} dibatalkan oleh perubahan kebutuhan.</li>
<li>Seluruh nilai batas pada bagian 3.1, seluruh kombinasi hak akses pada bagian 3.2, dan seluruh perpindahan status pada bagian 3.3 berperilaku sesuai harapan pada Test 2.</li>
<li>${sum1.fail} kegagalan Test 1 tersebar pada teknik ${failTek}. Penyebabnya fitur kelola akun yang belum ada, route template yang masih terbuka, nomor PO dan pesan yang tidak tampil, serta pencarian karakter khusus; tidak ada kegagalan pada Equivalence Partitioning maupun Decision Table (hak akses), dan tidak ada yang menyangkut perhitungan stok atau harga pokok.</li>
<li>Batasan: pengujian dijalankan pada SQLite lokal, bukan PostgreSQL produksi; TC-047 dan TC-200 s.d. TC-202 perlu diulang pada PostgreSQL. UAT belum dilakukan.</li>
</ol>`);

// ------------------------------------------------------------------ HTML
const css = `
@page { size: A4; margin: 15mm 13mm 17mm 13mm; }
* { box-sizing: border-box; }
body { font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; color: #1e293b; font-size: 9.4pt; line-height: 1.45; margin: 0; }
h1 { font-size: 23pt; margin: 6px 0 8px; line-height: 1.2; }
h2 { font-size: 13.5pt; color: #0f1f3d; border-bottom: 2px solid #0f1f3d; padding-bottom: 4px; margin: 22px 0 10px; break-after: avoid; }
h2 .no { color: #2563eb; }
h3 { font-size: 10.8pt; color: #0f1f3d; margin: 14px 0 6px; break-after: avoid; }
h3.mod { background: #e8eef8; border-left: 5px solid #0f1f3d; padding: 6px 10px; margin: 18px 0 8px; }
.modsub { display: block; font-size: 8pt; font-weight: 400; color: #475569; }
p, li { margin: 4px 0; }
ol, ul { margin: 2px 0; padding-left: 18px; }
code { font-family: Consolas, "Courier New", monospace; font-size: 8.2pt; background: #eef2f7; padding: 0 3px; border-radius: 3px; word-break: break-word; }
.cover { background: #0f1f3d; color: #fff; border-radius: 10px; padding: 26px 28px; margin-bottom: 14px; }
.cover-top { color: #93b4e6; font-size: 8.6pt; letter-spacing: 1.2px; }
.cover-sub { font-size: 11pt; color: #dbe6f7; }
.cover-meta { margin-top: 10px; font-size: 8.8pt; color: #b7c7e3; }
.cards { display: flex; gap: 10px; margin: 10px 0 14px; }
.card { flex: 1; border: 1px solid #e2e8f0; border-top: 4px solid #0f1f3d; border-radius: 8px; padding: 9px 11px; background: #f8fafc; break-inside: avoid; }
.card.red { border-top-color: #dc2626; } .card.green { border-top-color: #16a34a; } .card.orange { border-top-color: #ea580c; } .card.grey { border-top-color: #94a3b8; }
.card .lbl { font-size: 7.6pt; color: #64748b; text-transform: uppercase; letter-spacing: .5px; }
.card .val { font-size: 15pt; font-weight: 700; color: #0f1f3d; margin: 2px 0; }
.card .sub { font-size: 7.8pt; color: #475569; }
table { width: 100%; border-collapse: collapse; margin: 6px 0 12px; font-size: 8.6pt; }
thead { display: table-header-group; }
th { background: #0f1f3d; color: #fff; text-align: left; padding: 6px 7px; font-weight: 600; }
td { border-bottom: 1px solid #e2e8f0; padding: 5px 7px; vertical-align: top; }
tr { break-inside: avoid; }
tbody tr:nth-child(even) td { background: #f8fafc; }
table.kv td:first-child { width: 22%; font-weight: 600; color: #0f1f3d; }
table.small { font-size: 8pt; } table.small td { padding: 4px 6px; }
table.numtail td:nth-child(n+3), table.numtail th:nth-child(n+3) { text-align: right; white-space: nowrap; }
.badge { display: inline-block; padding: 1px 7px; border-radius: 10px; font-size: 7.4pt; font-weight: 700; white-space: nowrap; }
.b-crit { background: #fee2e2; color: #b91c1c; } .b-major { background: #ffedd5; color: #c2410c; }
.b-minor { background: #fef9c3; color: #a16207; } .b-trivial { background: #e2e8f0; color: #475569; }
.b-pass { background: #dcfce7; color: #15803d; } .b-fail { background: #fee2e2; color: #b91c1c; } .b-nr { background: #e2e8f0; color: #475569; }
.mut { color: #94a3b8; }
.note { border-left: 4px solid #2563eb; background: #eff6ff; padding: 8px 11px; border-radius: 4px; margin: 8px 0 12px; break-inside: avoid; }
.note.warn { border-left-color: #ea580c; background: #fff7ed; } .note.ok { border-left-color: #16a34a; background: #f0fdf4; }
.tc { border: 1px solid #cbd5e1; border-radius: 6px; margin: 0 0 7px; break-inside: avoid; overflow: hidden; }
.tc ol { margin: 0; } .tc li { margin: 0; }
.tc-h { background: #0f1f3d; color: #fff; padding: 3px 9px; display: flex; gap: 9px; align-items: baseline; }
.tc-h .id { font-weight: 700; font-size: 9.6pt; white-space: nowrap; }
.tc-h .ttl { flex: 1; font-size: 8.8pt; }
.tc-h .st { white-space: nowrap; }
.tc-h code { background: rgba(255,255,255,.16); color: #fff; }
table.tcm { margin: 0; font-size: 8.1pt; line-height: 1.35; }
table.tcm th { background: #f1f5f9; color: #0f1f3d; width: 16%; border-bottom: 1px solid #e2e8f0; padding: 2.5px 8px; vertical-align: top; font-weight: 600; }
table.tcm td { padding: 2.5px 8px; background: #fff !important; }
table.tcm tr:last-child td, table.tcm tr:last-child th { border-bottom: 0; }
.ev { font-size: 7.4pt; color: #64748b; margin-top: 2px; }
.shots { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
figure { margin: 0; break-inside: avoid; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; }
figure img { width: 100%; border-radius: 4px; }
figcaption { font-size: 8pt; color: #334155; margin-top: 4px; }
.small { font-size: 8pt; color: #475569; }
`;
const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>LAPORAN BLACKBOX TESTING SISTEM SIMS ASKARA</title><style>${css}</style></head><body>
${cover}${sec1}${sec2}${sec3}${sec4}${sec5}${sec6}${sec7}${sec8}
</body></html>`;
fs.writeFileSync(path.join(DOCS, 'report', 'laporan-blackbox.html'), html);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: 'load' });
const out = path.join(DOCS, 'Laporan_Blackbox_Testing.pdf');
await page.pdf({
    path: out,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: `<div style="width:100%;font-family:Segoe UI,Arial,sans-serif;font-size:7.5pt;color:#64748b;padding:0 13mm;display:flex;justify-content:space-between;">
      <span>PBL SIMS Askara — Laporan Blackbox Testing</span>
      <span>Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></span></div>`,
    margin: { top: '15mm', bottom: '17mm', left: '13mm', right: '13mm' },
});
await browser.close();
console.log('PDF selesai:', out);
