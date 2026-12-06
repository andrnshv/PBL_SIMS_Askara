// SC-16 Migrasi Accurate — TC-168 s.d. TC-180 (docs/05 §2.16). Fixture CSV di tests/e2e/fixtures/.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { Actor, idFrom } from './lib/actor.js';
import { one, val, q, variantBySku, productByName } from './lib/db.js';
import { USERS, FIXTURES } from './lib/env.js';
import { pageAs, expectText } from './lib/ui.js';
import { productWithVariants, setVariantStatus } from './lib/data.js';

let admin, gudang;
test.beforeAll(async () => {
    admin = await Actor.login(USERS.admin);
    gudang = await Actor.login(USERS.gudang);
});
test.afterAll(async () => {
    for (const a of [admin, gudang]) await a?.dispose();
});

const item = (code) => one('select * from accurate_items where accurate_code = ? order by id desc', code);

async function importUi(browser, file) {
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto('/accurate-migration');
    await page.locator('input[type="file"][name="file"]').setInputFiles(path.join(FIXTURES, file));
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.locator('form:has(input[name="file"]) button[type="submit"], form:has(input[name="file"]) button:not([type="button"])').first().click()]);
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page, batchId: idFrom(page.url(), /\/batches\/(\d+)/) };
}

const rowOf = (page, code) => page.locator('tbody tr', { hasText: code }).first();

async function openBatch(browser, role, code) {
    const { ctx, page } = await pageAs(browser, role);
    await page.goto(`/accurate-migration/batches/${item(code).batch_id}?q=${code}`);
    return { ctx, page };
}

async function mapUi(browser, code, variantId) {
    const { ctx, page } = await openBatch(browser, 'gudang', code);
    await rowOf(page, code).getByRole('button', { name: /Petakan|Ubah/ }).click();
    await page.locator('select[name="variant_id"]').selectOption(String(variantId));
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.getByRole('button', { name: 'Simpan pemetaan' }).click()]);
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page };
}

async function rowAction(browser, role, code, label) {
    const { ctx, page } = await openBatch(browser, role, code);
    page.removeAllListeners('dialog');
    page.on('dialog', (d) => d.accept());
    await Promise.all([page.waitForLoadState('domcontentloaded'), rowOf(page, code).getByRole('button', { name: label, exact: true }).click()]);
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page };
}

test('TC-168 [ACC-001] Template CSV dapat diunduh', async () => {
    const r = await gudang.get('/accurate-migration/template');
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toMatch(/text\/csv/);
    expect(r.html.replace(/^﻿/, '').split(/\r?\n/)[0]).toBe('kode_barang;nama_barang;satuan;stok;harga_jual;kategori');
});

test('TC-169 [ACC-002] Impor CSV valid membentuk batch dengan item belum dipetakan', async ({ browser }) => {
    const stockSum = Number(val('select coalesce(sum(current_stock),0) from product_variants'));
    const { ctx, page, batchId } = await importUi(browser, 'acc-valid.csv');
    await expectText(page, `3 item Accurate berhasil diimpor sebagai batch #${batchId}.`);
    await ctx.close();
    const rows = q('select accurate_code, mapping_status from accurate_items where batch_id = ? order by accurate_code', batchId);
    expect(rows).toEqual([
        { accurate_code: 'TC169-01', mapping_status: 'unmapped' },
        { accurate_code: 'TC169-02', mapping_status: 'unmapped' },
        { accurate_code: 'TC169-03', mapping_status: 'unmapped' },
    ]);
    expect(Number(val('select coalesce(sum(current_stock),0) from product_variants'))).toBe(stockSum);
});

test('TC-170 [ACC-003] File identik ditolak', async ({ browser }) => {
    const batch = item('TC169-01').batch_id;
    const before = Number(val('select count(*) from accurate_import_batches'));
    const { ctx, page } = await importUi(browser, 'acc-valid.csv');
    await expectText(page, `File ini identik dengan batch #${batch} (acc-valid.csv) yang sudah diimpor.`);
    await ctx.close();
    expect(Number(val('select count(*) from accurate_import_batches'))).toBe(before);
});

test('TC-171 [ACC-004] Kode yang sudah diimpor ditolak per baris', async ({ browser }) => {
    const first = item('TC169-01').batch_id;
    const { ctx, page, batchId } = await importUi(browser, 'acc-duplikat.csv');
    await ctx.close();
    expect(q('select accurate_code from accurate_items where batch_id = ?', batchId).map((r) => r.accurate_code)).toEqual(['TC171-01']);
    const report = JSON.parse(val('select error_report from accurate_import_batches where id = ?', batchId) || '[]');
    expect(report.map((e) => [e.code, e.message])).toEqual([['TC169-01', `Kode sudah pernah diimpor (batch #${first}).`]]);
    expect(page).toBeTruthy();
});

test('TC-172 [ACC-005] Stok negatif dan pecahan ditolak per baris', async ({ browser }) => {
    const { ctx, page, batchId } = await importUi(browser, 'acc-stok-invalid.csv');
    const details = page.locator('details summary', { hasText: 'baris ditolak saat impor' });
    if (await details.count()) await details.click(); // pengguna membuka "lihat rincian"
    const body = await page.locator('body').innerText();
    await ctx.close();
    expect(q('select accurate_code from accurate_items where batch_id = ?', batchId).map((r) => r.accurate_code)).toEqual(['TC172-OK']);
    const report = JSON.parse(val('select error_report from accurate_import_batches where id = ?', batchId) || '[]');
    const msg = Object.fromEntries(report.map((e) => [e.code, e.message]));
    expect(msg['TC172-NEG']).toBe('Stok tidak boleh negatif.');
    expect(msg['TC172-DEC']).toBe('Stok harus bilangan bulat (ditemukan "2,5").');
    expect(msg['TC172-NOL']).toBe('Stok harus bilangan bulat (ditemukan "0.500").');
    expect.soft(body, 'laporan kesalahan tampil di halaman batch').toContain('Stok tidak boleh negatif.');
});

test('TC-173 [ACC-006] Angka berformat ribuan dan desimal dibaca benar', async ({ browser }) => {
    const { ctx } = await importUi(browser, 'acc-format-angka.csv');
    await ctx.close();
    const a = item('TC173-01');
    const b = item('TC173-02');
    expect(a, 'TC173-01 diimpor').toBeTruthy();
    expect([Number(a.accurate_stock), Number(a.accurate_price)]).toEqual([1250, 1250.5]);
    expect(b, 'TC173-02 diimpor').toBeTruthy();
    expect(Number(b.accurate_price)).toBe(0.5);
});

test('TC-174 [ACC-007] Item dipetakan lalu diverifikasi', async ({ browser }) => {
    const { variants } = await productWithVariants(admin, 'TC174 Produk', [{ sku: 'TC174-A', name: 'TC174 A' }]);
    const a = await mapUi(browser, 'TC169-01', variants[0].id);
    await expectText(a.page, 'Item "TC169-01" dipetakan dan menunggu verifikasi.');
    await a.ctx.close();
    const b = await rowAction(browser, 'gudang', 'TC169-01', 'Verifikasi');
    await expectText(b.page, 'Item "TC169-01" terverifikasi.');
    await b.ctx.close();
    expect([item('TC169-01').mapping_status, Number(item('TC169-01').mapped_variant_id)]).toEqual(['verified', variants[0].id]);
});

test('TC-175 [ACC-008] Pemetaan dapat dibatalkan', async ({ browser }) => {
    const v = variantBySku('TC174-A');
    const a = await mapUi(browser, 'TC169-02', v.id);
    await a.ctx.close();
    const b = await rowAction(browser, 'gudang', 'TC169-02', 'Batalkan');
    await expectText(b.page, 'Pemetaan item "TC169-02" dibatalkan.');
    await b.ctx.close();
    expect([item('TC169-02').mapping_status, item('TC169-02').mapped_variant_id]).toEqual(['unmapped', null]);
});

test('TC-176 [ACC-009] Penolakan wajib alasan', async ({ browser }) => {
    const r = await gudang.send('POST', `/accurate-migration/items/${item('TC169-03').id}/reject`, { reason: '' }, { referer: `/accurate-migration/batches/${item('TC169-03').batch_id}` });
    expect(r.text).toContain('Alasan penolakan wajib diisi.');
    expect(item('TC169-03').mapping_status).toBe('unmapped');
    const { ctx, page } = await openBatch(browser, 'gudang', 'TC169-03');
    await rowOf(page, 'TC169-03').getByRole('button', { name: 'Tolak' }).click();
    await page.locator('textarea[name="reason"]').fill('Barang tidak dijual lagi');
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.getByRole('button', { name: 'Tolak item' }).click()]);
    await page.waitForLoadState('domcontentloaded');
    await expectText(page, 'Item "TC169-03" ditolak dan tidak ikut dimigrasikan.');
    await ctx.close();
    expect([item('TC169-03').mapping_status, item('TC169-03').rejected_reason]).toEqual(['rejected', 'Barang tidak dijual lagi']);
});

test('TC-177 [ACC-010] Admin membuka kembali item; Staff Gudang tidak dapat', async ({ browser }) => {
    const r = await gudang.send('POST', `/accurate-migration/items/${item('TC169-01').id}/reopen`, {}, { referer: '/accurate-migration', follow: false });
    expect(r.status).toBe(403);
    expect(item('TC169-01').mapping_status).toBe('verified');
    const a = await rowAction(browser, 'admin', 'TC169-01', 'Buka kembali');
    await a.ctx.close();
    const b = await rowAction(browser, 'admin', 'TC169-03', 'Buka kembali');
    await b.ctx.close();
    expect([item('TC169-01').mapping_status, item('TC169-03').mapping_status]).toEqual(['mapped', 'unmapped']);
});

test('TC-178 [ACC-011] Admin membuat varian dari item Accurate', async ({ browser }) => {
    const { ctx, page } = await openBatch(browser, 'admin', 'TC171-01');
    await rowOf(page, 'TC171-01').getByRole('button', { name: 'Petakan' }).click();
    await page.getByRole('button', { name: 'Buat varian baru' }).click();
    const form = page.locator('form[action$="/create-variant"]');
    await form.locator('input[name="product_name"]').fill('TC178 Produk Accurate');
    await form.locator('input[name="variant_name"]').fill('Standar');
    await form.locator('input[name="sku"]').fill('TC178-A');
    await form.locator('input[name="unit"]').fill('pcs');
    await form.locator('input[name="selling_price"]').fill('5000');
    await Promise.all([page.waitForLoadState('domcontentloaded'), form.locator('button:not([type="button"])').last().click()]);
    await page.waitForLoadState('domcontentloaded');
    await expectText(page, 'Varian "Standar" dibuat dan dipetakan. Menunggu verifikasi.');
    await ctx.close();
    const v = variantBySku('TC178-A');
    expect(productByName('TC178 Produk Accurate')).toBeTruthy();
    expect([Number(v.current_stock), Number(v.reorder_point)]).toEqual([0, 0]);
    expect([item('TC171-01').mapping_status, Number(item('TC171-01').mapped_variant_id)]).toEqual(['mapped', v.id]);
});

test('TC-179 [ACC-012] Staff Gudang tidak dapat membuat varian dari item', async () => {
    const r = await gudang.send('POST', `/accurate-migration/items/${item('TC172-OK').id}/create-variant`, { product_name: 'TC179 Produk', variant_name: 'X', sku: 'TC179-A', unit: 'pcs', selling_price: 1 }, { referer: '/accurate-migration', follow: false });
    expect(r.status).toBe(403);
    expect(variantBySku('TC179-A')).toBeUndefined();
});

test('TC-180 [ACC-013] Verifikasi ditolak untuk varian nonaktif; verifikasi massal melewati item', async ({ browser }) => {
    const { variants } = await productWithVariants(admin, 'TC180 Produk', [
        { sku: 'TC180-A', name: 'TC180 A' },
        { sku: 'TC180-B', name: 'TC180 B' },
        { sku: 'TC180-C', name: 'TC180 C' },
    ]);
    // Langkah 1–3: verifikasi tunggal item yang variannya dinonaktifkan.
    const m1 = await mapUi(browser, 'TC172-OK', variants[0].id);
    await m1.ctx.close();
    await setVariantStatus(admin, 'TC180-A', 'inactive');
    const a = await rowAction(browser, 'gudang', 'TC172-OK', 'Verifikasi');
    await expectText(a.page, 'tidak aktif atau sudah digabung. Petakan ulang sebelum verifikasi.');
    await a.ctx.close();
    expect(item('TC172-OK').mapping_status).toBe('mapped');
    // Langkah 4: verifikasi massal di satu batch (TC173-01 → varian nonaktif, TC173-02 → varian aktif).
    const m2 = await mapUi(browser, 'TC173-01', variants[2].id);
    await m2.ctx.close();
    const m3 = await mapUi(browser, 'TC173-02', variants[1].id);
    await m3.ctx.close();
    await setVariantStatus(admin, 'TC180-C', 'inactive');
    const { ctx, page } = await openBatch(browser, 'gudang', 'TC173-01');
    await page.goto(`/accurate-migration/batches/${item('TC173-01').batch_id}`);
    for (const code of ['TC173-01', 'TC173-02']) await rowOf(page, code).locator('input[type="checkbox"][name="ids[]"]').check();
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.getByRole('button', { name: 'Verifikasi yang dicentang' }).click()]);
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('body')).toContainText(/1 item diverifikasi\. 1 item dilewati/);
    await ctx.close();
    expect([item('TC173-02').mapping_status, item('TC173-01').mapping_status]).toEqual(['verified', 'mapped']);
});
