// Mengambil screenshot bukti "sesudah perbaikan" dari aplikasi uji (APP_ENV=e2e) setelah Test 2.
// Pemakaian: node tests/e2e/tools/capture-evidence.mjs
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { assertSafeEnvironment, ROOT, BASE, PASSWORD } from '../lib/env.js';
import { q } from '../lib/db.js';

assertSafeEnvironment();
const out = path.join(ROOT, 'docs', 'evidence', 'test-2', 'screenshots');
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();

async function login(email) {
    const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('/signin');
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', PASSWORD);
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.click('form[action$="/signin"] button[type="submit"]')]);
    await page.waitForLoadState('networkidle').catch(() => {});
    return { ctx, page };
}

const shots = [];
async function shot(page, name, caption) {
    const file = path.join(out, `${name}.png`);
    await page.screenshot({ path: file, fullPage: false });
    shots.push({ file: path.relative(ROOT, file).replace(/\\/g, '/'), caption, url: page.url() });
}

// FIX-05 — pesan "Berhasil login." di dashboard
{
    const { ctx, page } = await login('admin@test.com');
    await shot(page, 'FIX-05-dashboard-berhasil-login', 'FIX-05 / TC-001 — Pesan "Berhasil login." tampil di dashboard setelah login Admin');
    // FIX-01 — halaman Daftar Akun
    await page.goto('/users');
    await shot(page, 'FIX-01-daftar-akun', 'FIX-01 / TC-033 — Halaman Daftar Akun (peran, status, aksi Ubah/Nonaktifkan/Aktifkan)');
    await ctx.close();
}

// FIX-02 — nomor PO di detail penerimaan (Staff Gudang)
{
    const rid = q("select r.id from stock_receipts r join suppliers s on s.id = r.supplier_id where s.name = 'TC088 Supplier' order by r.id limit 1")[0]?.id;
    const { ctx, page } = await login('gudang@test.com');
    await page.goto(`/stock/receipts/${rid}`);
    await shot(page, 'FIX-02-detail-penerimaan-nomor-po', 'FIX-02 / TC-103 — Detail penerimaan menampilkan "Nomor PO" bagi Staff Gudang');
    await ctx.close();
}

// FIX-03 — route template 404
{
    const { ctx, page } = await login('penjualan@test.com');
    const resp = await page.goto('/calendar');
    await shot(page, 'FIX-03-route-template-404', `FIX-03 / TC-196 — /calendar kini mengembalikan HTTP ${resp.status()} untuk Staff Penjualan`);
    await ctx.close();
}

await browser.close();
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ capturedAt: new Date().toISOString(), shots }, null, 2));
console.log(JSON.stringify(shots, null, 2));
