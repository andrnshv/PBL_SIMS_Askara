// SC-06 Supplier — TC-061 s.d. TC-069 (docs/05 §2.6)
import { test, expect } from '@playwright/test';
import { Actor } from './lib/actor.js';
import { one, val } from './lib/db.js';
import { USERS } from './lib/env.js';
import { pageAs, expectText, fill, submitFormWith } from './lib/ui.js';
import { createSupplier, createPO, productWithVariants } from './lib/data.js';

let admin, pembelian;
test.beforeAll(async () => {
    admin = await Actor.login(USERS.admin);
    pembelian = await Actor.login(USERS.pembelian);
});
test.afterAll(async () => {
    await admin?.dispose();
    await pembelian?.dispose();
});

const supplierRow = (page, name) => page.locator('tr', { hasText: name }).first();

test('TC-061 [SUP-001] Staff Pembelian menambah supplier', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'pembelian');
    await page.goto('/suppliers/create');
    await fill(page, { name: 'TC061 CV Sumber Teknik', contact_person: 'Budi', phone: '0811111', email: 'tc061@supplier.test' });
    await submitFormWith(page, 'contact_person');
    await expectText(page, 'Supplier berhasil ditambahkan.');
    await page.goto('/suppliers?q=TC061');
    await expect(supplierRow(page, 'TC061 CV Sumber Teknik')).toContainText('Aktif');
    await ctx.close();
});

test('TC-062 [SUP-002] Data supplier dapat diubah', async ({ browser }) => {
    const s = one('select * from suppliers where name = ?', 'TC061 CV Sumber Teknik');
    const { ctx, page } = await pageAs(browser, 'pembelian');
    await page.goto(`/suppliers/${s.id}/edit`);
    await fill(page, { phone: '0822222', address: 'Malang' });
    await submitFormWith(page, 'contact_person');
    await expectText(page, 'Data supplier berhasil diperbarui.');
    await ctx.close();
    expect(one('select phone, address from suppliers where id = ?', s.id)).toEqual({ phone: '0822222', address: 'Malang' });
});

test('TC-063 [SUP-003] Nama supplier ganda (beda huruf/spasi) ditolak', async ({ browser }) => {
    const before = Number(val('select count(*) from suppliers'));
    const { ctx, page } = await pageAs(browser, 'pembelian');
    await page.goto('/suppliers/create');
    await fill(page, { name: '  tc061 cv sumber TEKNIK ' });
    await submitFormWith(page, 'contact_person');
    await expectText(page, 'Nama supplier sudah digunakan.');
    await ctx.close();
    expect(Number(val('select count(*) from suppliers'))).toBe(before);
});

test('TC-064 [SUP-004] Email supplier tidak valid ditolak', async () => {
    const r = await pembelian.send('POST', '/suppliers', { name: 'TC064 Supplier', email: 'bukan-email' }, { referer: '/suppliers/create' });
    expect(r.text).toContain('Format email tidak valid.');
    expect(one('select id from suppliers where name = ?', 'TC064 Supplier')).toBeUndefined();
});

async function clickRowButton(browser, role, name, label) {
    const { ctx, page } = await pageAs(browser, role);
    await page.goto(`/suppliers?q=${encodeURIComponent(name)}`);
    await Promise.all([page.waitForLoadState('domcontentloaded'), supplierRow(page, name).getByRole('button', { name: label }).click()]);
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page };
}

test('TC-065 [SUP-005] Supplier dengan PO terbuka tidak dapat dinonaktifkan', async ({ browser }) => {
    const sup = await createSupplier(pembelian, 'TC065 Supplier');
    const { variants } = await productWithVariants(admin, 'TC065 Produk', [{ sku: 'TC065-A' }]);
    await createPO(pembelian, sup.id, [{ variant_id: variants[0].id, qty: 2, cost: 1000 }], { action: 'draft' });
    const { ctx, page } = await clickRowButton(browser, 'pembelian', 'TC065 Supplier', 'Nonaktifkan');
    await expectText(page, 'Supplier masih memiliki Purchase Order yang belum selesai (draft/dikirim/parsial). Selesaikan atau batalkan PO terlebih dahulu.');
    await ctx.close();
    expect(Number(val('select is_active from suppliers where id = ?', sup.id))).toBe(1);
});

test('TC-066 [SUP-006] Supplier tanpa PO terbuka dapat dinonaktifkan', async ({ browser }) => {
    const sup = await createSupplier(pembelian, 'TC066 Supplier');
    const { ctx, page } = await clickRowButton(browser, 'pembelian', 'TC066 Supplier', 'Nonaktifkan');
    await expectText(page, 'Supplier berhasil dinonaktifkan.');
    await ctx.close();
    expect(Number(val('select is_active from suppliers where id = ?', sup.id))).toBe(0);
});

test('TC-067 [SUP-007] Supplier nonaktif tidak muncul di pilihan PO dan stok masuk', async ({ browser }) => {
    const b = await pageAs(browser, 'pembelian');
    await b.page.goto('/purchase-orders/create');
    const poOptions = await b.page.locator('select[name="supplier_id"] option').allTextContents();
    await b.ctx.close();
    const g = await pageAs(browser, 'gudang');
    await g.page.goto('/stock/incoming');
    const inOptions = await g.page.locator('select[name="supplier_id"] option').allTextContents();
    await g.ctx.close();
    expect(poOptions.some((o) => o.includes('TC066 Supplier')), 'muncul di form PO').toBe(false);
    expect(inOptions.some((o) => o.includes('TC066 Supplier')), 'muncul di form stok masuk').toBe(false);
});

test('TC-068 [SUP-008] Supplier nonaktif dapat diaktifkan kembali', async ({ browser }) => {
    const { ctx, page } = await clickRowButton(browser, 'pembelian', 'TC066 Supplier', 'Aktifkan');
    await expectText(page, 'Supplier berhasil diaktifkan kembali.');
    await page.goto('/purchase-orders/create');
    const options = await page.locator('select[name="supplier_id"] option').allTextContents();
    await ctx.close();
    expect(options.some((o) => o.includes('TC066 Supplier'))).toBe(true);
});

test('TC-069 [SUP-009] Pencarian dan filter status supplier', async ({ browser }) => {
    await createSupplier(pembelian, 'TC069 Nonaktif');
    await pembelian.send('DELETE', `/suppliers/${val('select id from suppliers where name = ?', 'TC069 Nonaktif')}`, {}, { referer: '/suppliers' });
    const { ctx, page } = await pageAs(browser, 'pembelian');
    const problems = [];
    await page.goto('/suppliers?q=TC06&per_page=50');
    const all = await page.locator('tbody').innerText();
    for (const n of ['TC061 CV Sumber Teknik', 'TC065 Supplier', 'TC066 Supplier', 'TC069 Nonaktif']) if (!all.includes(n)) problems.push(`pencarian: ${n} tidak tampil`);
    if (all.includes('TC028 Supplier')) problems.push('pencarian: supplier tidak cocok ikut tampil');
    await page.goto('/suppliers?q=TC06&status=inactive');
    const inactive = await page.locator('tbody').innerText();
    if (!inactive.includes('TC069 Nonaktif') || inactive.includes('TC061 CV Sumber Teknik')) problems.push('filter nonaktif salah');
    await page.goto('/suppliers?q=TC06&status=active');
    const active = await page.locator('tbody').innerText();
    if (active.includes('TC069 Nonaktif') || !active.includes('TC061 CV Sumber Teknik')) problems.push('filter aktif salah');
    const body = await page.locator('body').innerText();
    const total = Number(val('select count(*) from suppliers'));
    const aktif = Number(val('select count(*) from suppliers where is_active = 1'));
    const nonaktif = total - aktif;
    for (const n of [total, aktif, nonaktif]) if (!new RegExp(`\\b${n}\\b`).test(body)) problems.push(`kartu ringkasan tidak memuat angka ${n}`);
    await ctx.close();
    expect(problems, problems.join('\n')).toEqual([]);
});
