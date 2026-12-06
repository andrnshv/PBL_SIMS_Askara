// SC-14 Rename & SC-15 Merge — TC-151 s.d. TC-167, ditambah TC-048, TC-059, TC-060 yang bergantung
// pada TC-151/TC-158 (docs/05 §2.4, §2.5, §2.14, §2.15, tabel ketergantungan §3.3).
import { test, expect } from '@playwright/test';
import { Actor } from './lib/actor.js';
import { one, val, q, variantBySku, productByName, stockOf, movementsOf } from './lib/db.js';
import { USERS, day } from './lib/env.js';
import { pageAs, expectText } from './lib/ui.js';
import { productWithVariants, createProduct, stockIn, sell, createSupplier, createPO, receivePO, mergeVariants, opname, setVariantStatus } from './lib/data.js';

let admin, gudang, penjualan, pembelian;
test.beforeAll(async () => {
    admin = await Actor.login(USERS.admin);
    gudang = await Actor.login(USERS.gudang);
    penjualan = await Actor.login(USERS.penjualan);
    pembelian = await Actor.login(USERS.pembelian);
});
test.afterAll(async () => {
    for (const a of [admin, gudang, penjualan, pembelian]) await a?.dispose();
});

/** Rename via modal "Ubah Nama". sku = null → produk induk. */
async function renameUi(browser, productId, sku, newName, reason) {
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto(`/products/${productId}`);
    const trigger = sku
        ? page.locator('tr, li, div.rounded-xl, article', { hasText: sku }).getByRole('button', { name: 'Ubah Nama' }).first()
        : page.getByRole('button', { name: 'Ubah Nama' }).first();
    await trigger.click();
    const form = page.locator('form:has(input[name="reason"])');
    await form.locator('input[name="name"]').fill(newName);
    if (reason) await form.locator('input[name="reason"]').fill(reason);
    await Promise.all([page.waitForLoadState('domcontentloaded'), form.getByRole('button', { name: 'Simpan' }).click()]);
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page };
}

// ---------------- SC-14 Rename ----------------

test('TC-151 [RNM-001] Rename produk tercatat dan tampil di detail', async ({ browser }) => {
    const p = await createProduct(admin, 'TC151 Gerinda');
    const { ctx, page } = await renameUi(browser, p.id, null, 'TC151 Gerinda Tangan', 'Koreksi ejaan');
    await expectText(page, 'Nama produk diubah dari "TC151 Gerinda" menjadi "TC151 Gerinda Tangan".');
    await expectText(page, 'Koreksi ejaan');
    await ctx.close();
    const log = one('select * from product_rename_logs where product_id = ? order by id desc', p.id);
    expect([log.entity_type, log.old_name, log.new_name, log.reason, log.variant_id]).toEqual(['product', 'TC151 Gerinda', 'TC151 Gerinda Tangan', 'Koreksi ejaan', null]);
    expect(val('select name from users where id = ?', log.changed_by)).toBe('Staff Gudang E2E');
    expect(log.changed_at).toBeTruthy();
});

test('TC-048 [PRD-011] Detail produk menampilkan varian dan riwayat rename', async ({ browser }) => {
    const p = productByName('TC151 Gerinda Tangan');
    expect(p, 'prasyarat TC-151').toBeTruthy();
    await admin.send('POST', `/products/${p.id}/variants`, { sku: 'TC048-A', name: 'TC048 Varian', unit: 'pcs', selling_price: 1000, reorder_point: 1, status: 'active' }, { referer: `/products/${p.id}/variants/create` });
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/products/${p.id}`);
    const body = await page.locator('body').innerText();
    await ctx.close();
    for (const s of ['TC048-A', 'TC151 Gerinda', 'TC151 Gerinda Tangan', 'Koreksi ejaan', 'Staff Gudang E2E']) expect(body, s).toContain(s);
});

test('TC-152 [RNM-002] Rename varian tercatat di log', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC152 Produk', [{ sku: 'TC152-A', name: 'Kecil' }]);
    const { ctx, page } = await renameUi(browser, product.id, 'TC152-A', 'Ukuran Kecil');
    await expectText(page, 'Nama varian diubah dari "Kecil" menjadi "Ukuran Kecil".');
    await ctx.close();
    const log = one('select * from product_rename_logs where variant_id = ?', variants[0].id);
    expect([log.entity_type, log.old_name, log.new_name]).toEqual(['variant', 'Kecil', 'Ukuran Kecil']);
});

test('TC-153 [RNM-003] Transaksi lama tetap terhubung dan tampil dengan nama baru', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC153 Produk', [{ sku: 'TC153-A', name: 'Lama' }]);
    const v = variants[0];
    await stockIn(gudang, [{ variant_id: v.id, qty: 5 }]);
    const sid = await sell(penjualan, [{ variant_id: v.id, quantity: 2 }]);
    const nItems = Number(val('select count(*) from sale_items where variant_id = ?', v.id));
    const nMoves = movementsOf(v.id).length;
    const r = await renameUi(browser, product.id, 'TC153-A', 'Baru');
    await r.ctx.close();
    const s = await pageAs(browser, 'penjualan');
    await s.page.goto(`/sales/history/${sid}`);
    const saleBody = await s.page.locator('main, body').first().innerText();
    await s.page.goto(`/stock/history?variant=${v.id}`);
    const histBody = await s.page.locator('tbody').innerText();
    await s.ctx.close();
    expect(saleBody).toContain('Baru');
    expect(histBody).toContain('Baru');
    expect(histBody).not.toContain('Lama');
    expect(Number(val('select count(*) from sale_items where variant_id = ?', v.id))).toBe(nItems);
    expect(movementsOf(v.id).length).toBe(nMoves);
});

test('TC-154 [RNM-004] Nama sama dengan nama saat ini ditolak tanpa log', async ({ browser }) => {
    const p = productByName('TC151 Gerinda Tangan');
    const logs = Number(val('select count(*) from product_rename_logs'));
    const { ctx, page } = await renameUi(browser, p.id, null, 'TC151 Gerinda Tangan');
    await expectText(page, 'Nama baru sama dengan nama saat ini.');
    await ctx.close();
    expect(Number(val('select count(*) from product_rename_logs'))).toBe(logs);
});

test('TC-155 [RNM-005] Nama baru kosong ditolak', async () => {
    const p = productByName('TC151 Gerinda Tangan');
    const r = await gudang.send('PATCH', `/products/${p.id}/rename`, { name: '' }, { referer: `/products/${p.id}` });
    expect(r.text).toContain('Nama baru wajib diisi.');
});

test('TC-156 [RNM-006] Nama produk/varian yang sudah dipakai ditolak', async ({ browser }) => {
    const p = productByName('TC151 Gerinda Tangan');
    expect(productByName('TC038 Gerinda Tangan'), 'prasyarat TC-038').toBeTruthy();
    const a = await renameUi(browser, p.id, null, 'TC038 Gerinda Tangan');
    await expectText(a.page, 'Nama produk sudah digunakan.');
    await a.ctx.close();
    const { product } = await productWithVariants(admin, 'TC156 Produk', [{ sku: 'TC156-A', name: 'Varian A' }, { sku: 'TC156-B', name: 'Varian B' }]);
    const b = await renameUi(browser, product.id, 'TC156-B', 'Varian A');
    await expectText(b.page, 'Nama varian sudah dipakai di produk ini.');
    await b.ctx.close();
    expect(variantBySku('TC156-B').name).toBe('Varian B');
});

// ---------------- SC-15 Merge ----------------

/** Merge via antarmuka. sources: [variantId], target: variantId */
async function mergeUi(browser, productId, targetId, sourceIds, reason) {
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/products/${productId}/variants/merge`);
    if (!/\/variants\/merge$/.test(page.url())) return { ctx, page };
    const selects = page.locator('select[x-model="row.id"]');
    for (let i = 0; i < sourceIds.length; i++) {
        if (i > 0) await page.getByRole('button', { name: '+ Tambah varian lain' }).click();
        await selects.nth(i).selectOption(String(sourceIds[i]));
    }
    await page.locator('select[name="target_variant_id"]').selectOption(String(targetId));
    if (reason) await page.locator('textarea[name="reason"]').fill(reason);
    await page.locator('input[type="checkbox"][x-model="agree"]').check();
    const btn = page.getByRole('button', { name: 'Gabungkan Varian' });
    if (!(await btn.isEnabled())) {
        test.info().annotations.push({ type: 'validasi antarmuka', description: 'Tombol "Gabungkan Varian" dinonaktifkan antarmuka; formulir dikirim langsung agar validasi server teruji.' });
        await btn.evaluate((b) => b.removeAttribute('disabled'));
    }
    await Promise.all([page.waitForLoadState('domcontentloaded'), btn.click()]);
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page };
}

test('TC-158 [MRG-001] Merge memindahkan stok, menandai sumber, dan mencatat log', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC158 Produk', [{ sku: 'TC158-A', name: 'TC158 A' }, { sku: 'TC158-B', name: 'TC158 B' }]);
    const [A, B] = variants;
    await stockIn(gudang, [{ variant_id: A.id, qty: 5 }, { variant_id: B.id, qty: 3 }]);
    const { ctx, page } = await mergeUi(browser, product.id, B.id, [A.id], 'Duplikat dari Accurate');
    await expectText(page, '1 varian berhasil digabung ke "TC158 B". 5 unit stok dipindahkan.');
    await ctx.close();
    const a = variantBySku('TC158-A');
    expect([stockOf('TC158-B'), Number(a.current_stock), a.status, Number(a.merged_into_variant_id)]).toEqual([8, 0, 'merged', B.id]);
    const log = one('select * from product_merge_logs where target_variant_id = ?', B.id);
    const src = JSON.parse(log.sources);
    expect(src.map((s) => [s.variant_id, s.stock_transferred])).toEqual([[A.id, 5]]);
    expect(log.reason).toBe('Duplikat dari Accurate');
    const mA = movementsOf(A.id).at(-1);
    const mB = movementsOf(B.id).at(-1);
    expect([mA.movement_type, mA.qty_change, mA.stock_before, mA.stock_after]).toEqual(['merge_adjustment', -5, 5, 0]);
    expect([mB.movement_type, mB.qty_change, mB.stock_before, mB.stock_after]).toEqual(['merge_adjustment', 5, 3, 8]);
});

test('TC-059 [VAR-011] Varian yang sudah digabung ditolak dihapus', async () => {
    const a = variantBySku('TC158-A');
    expect(a?.status, 'prasyarat TC-158').toBe('merged');
    const r = await admin.send('DELETE', `/products/${a.product_id}/variants/${a.id}`, {}, { referer: `/products/${a.product_id}` });
    expect(r.text).toContain('sudah digabungkan ke varian lain sehingga tidak dapat dihapus');
    expect(variantBySku('TC158-A')).toBeTruthy();
});

test('TC-060 [VAR-012] Halaman/PUT ubah varian yang sudah digabung menghasilkan 404', async () => {
    const a = variantBySku('TC158-A');
    expect((await admin.get(`/products/${a.product_id}/variants/${a.id}/edit`)).status).toBe(404);
    const r = await admin.send('PUT', `/products/${a.product_id}/variants/${a.id}`, { sku: a.sku, unit: 'pcs', selling_price: 1, reorder_point: 1, status: 'active' }, { referer: '/', follow: false });
    expect(r.status).toBe(404);
});

test('TC-157 [RNM-007] Varian yang sudah digabung tidak dapat diubah namanya', async () => {
    const a = variantBySku('TC158-A');
    const r = await gudang.send('PATCH', `/products/${a.product_id}/variants/${a.id}/rename`, { name: 'TC157 Baru' }, { referer: `/products/${a.product_id}` });
    expect(r.text).toContain('Varian yang sudah digabung tidak dapat diubah namanya.');
    expect(variantBySku('TC158-A').name).toBe('TC158 A');
});

test('TC-159 [MRG-002] Harga pokok tujuan = rata-rata tertimbang setelah merge', async () => {
    const sup = await createSupplier(pembelian, 'TC159 Supplier');
    // Kasus a: tujuan stok 0 & harga pokok 0; sumber 5 @1.000
    const a = await productWithVariants(admin, 'TC159a Produk', [{ sku: 'TC159a-T', name: 'Tujuan' }, { sku: 'TC159a-S', name: 'Sumber' }]);
    const poA = await createPO(pembelian, sup.id, [{ variant_id: a.variants[1].id, qty: 5, cost: 1000 }]);
    await receivePO(gudang, poA, [{ variant_id: a.variants[1].id, qty: 5 }]);
    await mergeVariants(admin, a.product.id, a.variants[0].id, [a.variants[1].id]);
    const ta = variantBySku('TC159a-T');
    // Kasus b: tujuan 10 @2.000; sumber 10 @1.000
    const b = await productWithVariants(admin, 'TC159b Produk', [{ sku: 'TC159b-T', name: 'Tujuan' }, { sku: 'TC159b-S', name: 'Sumber' }]);
    const poB = await createPO(pembelian, sup.id, [{ variant_id: b.variants[0].id, qty: 10, cost: 2000 }, { variant_id: b.variants[1].id, qty: 10, cost: 1000 }]);
    await receivePO(gudang, poB, [{ variant_id: b.variants[0].id, qty: 10 }, { variant_id: b.variants[1].id, qty: 10 }]);
    await mergeVariants(admin, b.product.id, b.variants[0].id, [b.variants[1].id]);
    const tb = variantBySku('TC159b-T');
    expect([Number(ta.cost_price), Number(ta.current_stock)]).toEqual([1000, 5]);
    expect([Number(tb.cost_price), Number(tb.current_stock)]).toEqual([1500, 20]);
});

test('TC-160 [MRG-003] Riwayat varian sumber tetap tampil setelah merge', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC160 Produk', [{ sku: 'TC160-A', name: 'TC160 A' }, { sku: 'TC160-B', name: 'TC160 B' }]);
    const [A, B] = variants;
    await stockIn(gudang, [{ variant_id: A.id, qty: 6 }]);
    const sid = await sell(penjualan, [{ variant_id: A.id, quantity: 2 }]);
    await mergeVariants(admin, product.id, B.id, [A.id]);
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/sales/history/${sid}`);
    const sale = await page.locator('body').innerText();
    await page.goto(`/stock/history?variant=${A.id}`);
    const hist = await page.locator('tbody').innerText();
    await ctx.close();
    expect(sale).toContain('TC160-A');
    const types = movementsOf(A.id).map((m) => m.movement_type);
    expect(types).toEqual(['receipt', 'sale', 'merge_adjustment']);
    expect((hist.match(/TC160-A/g) || []).length).toBeGreaterThanOrEqual(3);
});

test('TC-161 [MRG-004] Produk terlaris menggabungkan penjualan varian sumber dan tujuan', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC161 Produk', [{ sku: 'TC161-A', name: 'TC161 A', price: 9000000 }, { sku: 'TC161-B', name: 'TC161 B', price: 9000000 }]);
    const [A, B] = variants;
    await stockIn(gudang, [{ variant_id: A.id, qty: 5 }, { variant_id: B.id, qty: 5 }]);
    await sell(penjualan, [{ variant_id: A.id, quantity: 2 }], 100000000);
    await sell(penjualan, [{ variant_id: B.id, quantity: 3 }], 100000000);
    await mergeVariants(admin, product.id, B.id, [A.id]);
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/?start=${day(0)}&end=${day(0)}`);
    const body = await page.locator('body').innerText();
    const rows = await page.locator(':is(tr, li, div):has-text("TC161 Produk"):not(:has(:is(tr, li, div):has-text("TC161 Produk")))').allInnerTexts();
    await ctx.close();
    expect((body.match(/TC161 Produk/g) || []).length, 'muncul satu kali').toBe(1);
    expect(rows.join(' '), 'jumlah terjual 5').toMatch(/\b5\b/);
});

test('TC-162 [MRG-005] Tujuan yang ikut dipilih sebagai sumber ditolak', async () => {
    const { product, variants } = await productWithVariants(admin, 'TC162 Produk', [{ sku: 'TC162-A', name: 'A' }, { sku: 'TC162-B', name: 'B' }]);
    const r = await mergeVariants(admin, product.id, variants[0].id, [variants[0].id, variants[1].id]);
    expect(r.text).toContain('Varian tujuan tidak boleh ikut dipilih sebagai varian yang digabungkan.');
    expect(variantBySku('TC162-B').status).toBe('active');
});

test('TC-163 [MRG-006] Satuan berbeda ditolak', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC163 Produk', [{ sku: 'TC163-A', name: 'A', unit: 'box' }, { sku: 'TC163-B', name: 'B', unit: 'pcs' }]);
    const { ctx, page } = await mergeUi(browser, product.id, variants[1].id, [variants[0].id]);
    await expectText(page, 'berbeda dengan varian tujuan');
    await ctx.close();
    expect(variantBySku('TC163-A').status).toBe('active');
});

test('TC-164 [MRG-007] Sumber di PO terbuka atau draft opname ditolak', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC164 Produk', [{ sku: 'TC164-A', name: 'A' }, { sku: 'TC164-B', name: 'B' }]);
    const [A, B] = variants;
    const sup = await createSupplier(pembelian, 'TC164 Supplier');
    const po = await createPO(pembelian, sup.id, [{ variant_id: A.id, qty: 1, cost: 1 }], { action: 'draft' });
    const a = await mergeUi(browser, product.id, B.id, [A.id]);
    await expectText(a.page, 'masih ada di Purchase Order yang belum selesai');
    await a.ctx.close();
    await pembelian.send('DELETE', `/purchase-orders/${po}`, {}, { referer: `/purchase-orders/${po}` });
    await opname(gudang, [{ variant_id: A.id, counted: 0 }], { action: 'draft' });
    const b = await mergeUi(browser, product.id, B.id, [A.id]);
    await expectText(b.page, 'masih ada di dokumen stock opname yang belum selesai');
    await b.ctx.close();
    expect(variantBySku('TC164-A').status).toBe('active');
});

test('TC-165 [MRG-008] Tujuan nonaktif ditolak', async () => {
    const { product, variants } = await productWithVariants(admin, 'TC165 Produk', [{ sku: 'TC165-A', name: 'A' }, { sku: 'TC165-B', name: 'B' }]);
    await setVariantStatus(admin, 'TC165-B', 'inactive');
    const r = await mergeVariants(admin, product.id, variants[1].id, [variants[0].id]);
    expect(r.text).toContain('Varian tujuan harus berstatus Aktif.');
    expect(variantBySku('TC165-A').status).toBe('active');
});

test('TC-166 [MRG-009] Produk dengan satu varian tidak dapat membuka halaman merge', async ({ browser }) => {
    const { product } = await productWithVariants(admin, 'TC166 Produk', [{ sku: 'TC166-A', name: 'A' }]);
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/products/${product.id}/variants/merge`);
    await expect(page).toHaveURL(new RegExp(`/products/${product.id}$`));
    await expectText(page, 'Penggabungan membutuhkan minimal dua varian yang belum digabung dan minimal satu varian berstatus Aktif.');
    await ctx.close();
});

test('TC-167 [MRG-010] Staff Gudang mengajukan merge dan Admin menyetujui (GAP-02)', async ({ browser }) => {
    // CR-01 (6 Des 2026): FR-06 diubah, merge dilakukan langsung oleh Admin; TC dibatalkan pada Test 2 (Not Run).
    test.skip(process.env.E2E_RUN !== 'test-1', 'Dibatalkan oleh CR-01: FR-06 diubah, merge oleh Admin (docs/07, FIX-04).');
    const { product } = await productWithVariants(admin, 'TC167 Produk', [{ sku: 'TC167-A', name: 'A' }, { sku: 'TC167-B', name: 'B' }]);
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto(`/products/${product.id}`);
    const ajukan = page.getByRole('link', { name: /Ajukan.*(gabung|merge)|Gabung/i }).or(page.getByRole('button', { name: /Ajukan.*(gabung|merge)/i }));
    const count = await ajukan.count();
    const merge = await page.request.get(`/products/${product.id}/variants/merge`, { failOnStatusCode: false });
    await ctx.close();
    expect(count, 'Fitur tidak tersedia: Staff Gudang tidak memiliki aksi pengajuan penggabungan (GAP-02, FR-06).').toBeGreaterThan(0);
    expect(merge.status()).not.toBe(403);
});
