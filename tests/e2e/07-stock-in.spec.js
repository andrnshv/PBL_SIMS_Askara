// SC-08 Stok Masuk & Penerimaan — TC-087 s.d. TC-103 (docs/05 §2.8)
import { test, expect } from '@playwright/test';
import { Actor, idFrom } from './lib/actor.js';
import { one, val, q, variantBySku, stockOf, movementsOf } from './lib/db.js';
import { USERS, day } from './lib/env.js';
import { pageAs, expectText, pickVariant } from './lib/ui.js';
import { productWithVariants, createSupplier, createPO, receivePO, stockIn, sell } from './lib/data.js';

let admin, pembelian, gudang, penjualan;
test.beforeAll(async () => {
    admin = await Actor.login(USERS.admin);
    pembelian = await Actor.login(USERS.pembelian);
    gudang = await Actor.login(USERS.gudang);
    penjualan = await Actor.login(USERS.penjualan);
});
test.afterAll(async () => {
    for (const a of [admin, pembelian, gudang, penjualan]) await a?.dispose();
});

const variant = async (tc, opts = {}) => (await productWithVariants(admin, `${tc} Produk`, [{ sku: `${tc}-A`, ...opts }])).variants[0];

async function saveReceiptUi(page) {
    await Promise.all([page.waitForURL(/\/stock\/receipts\/\d+$|\/stock\/incoming/), page.getByRole('button', { name: 'Simpan penerimaan' }).click()]);
    await page.waitForLoadState('domcontentloaded');
    return idFrom(page.url(), /\/stock\/receipts\/(\d+)$/);
}

async function voidUi(browser, receiptId, reason) {
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto(`/stock/receipts/${receiptId}`);
    await page.getByRole('button', { name: 'Batalkan penerimaan' }).click();
    if (reason !== undefined) await page.locator('textarea[name="void_reason"]').fill(reason);
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.getByRole('button', { name: 'Ya, batalkan' }).click()]);
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page };
}

test('TC-087 [RCV-001] Stok masuk tanpa PO menambah stok dan mencatat pergerakan', async ({ browser }) => {
    const v = await variant('TC087');
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto('/stock/incoming');
    await pickVariant(page, 'TC087-A');
    await page.locator('tbody tr', { hasText: 'TC087-A' }).locator('input[name$="[qty]"]').fill('20');
    const id = await saveReceiptUi(page);
    await expectText(page, 'Stok masuk berhasil disimpan.');
    await ctx.close();
    const r = one('select * from stock_receipts where id = ?', id);
    expect(r.receipt_no).toMatch(new RegExp(`^IN-${day(0).replace(/-/g, '')}-\\d{3}$`));
    expect(stockOf('TC087-A')).toBe(20);
    const m = movementsOf(v.id);
    expect(m.map((x) => [x.movement_type, x.qty_change, x.stock_before, x.stock_after])).toEqual([['receipt', 20, 0, 20]]);
    expect(val('select name from users where id = ?', m[0].created_by)).toBe('Staff Gudang E2E');
    expect(Number(variantBySku('TC087-A').cost_price)).toBe(0);
});

async function receiveUi(browser, poId, sku, qty, notes) {
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto(`/stock/incoming?po=${poId}`);
    await page.locator('tbody tr', { hasText: sku }).locator('input[name$="[qty]"]').fill(String(qty));
    if (notes) await page.locator('textarea[name="notes"]').fill(notes);
    const id = await saveReceiptUi(page);
    return { ctx, page, id };
}

test('TC-088 [RCV-002] Penerimaan sebagian dari PO', async ({ browser }) => {
    const v = await variant('TC088');
    const sup = await createSupplier(pembelian, 'TC088 Supplier');
    const po = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 10, cost: 1000 }]);
    const { ctx, id } = await receiveUi(browser, po, 'TC088-A', 4);
    await ctx.close();
    expect(id).toBeTruthy();
    expect(stockOf('TC088-A')).toBe(4);
    expect(Number(val('select qty_received from purchase_order_items where purchase_order_id = ?', po))).toBe(4);
    expect(val('select status from purchase_orders where id = ?', po)).toBe('partial');
});

test('TC-089 [RCV-003] Penerimaan sisa PO menjadikan status received', async ({ browser }) => {
    const po = val("select id from purchase_orders where supplier_id = (select id from suppliers where name = 'TC088 Supplier')");
    const { ctx } = await receiveUi(browser, po, 'TC088-A', 6);
    await ctx.close();
    expect(stockOf('TC088-A')).toBe(10);
    expect(Number(val('select qty_received from purchase_order_items where purchase_order_id = ?', po))).toBe(10);
    expect(val('select status from purchase_orders where id = ?', po)).toBe('received');
});

test('TC-090 [RCV-004] Harga pokok rata-rata tertimbang setelah penerimaan PO', async ({ browser }) => {
    const v = await variant('TC090');
    const sup = await createSupplier(pembelian, 'TC090 Supplier');
    const po1 = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 10, cost: 1000 }]);
    await receivePO(gudang, po1, [{ variant_id: v.id, qty: 10 }]);
    expect(Number(variantBySku('TC090-A').cost_price)).toBe(1000);
    const po2 = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 10, cost: 2000 }]);
    await receivePO(gudang, po2, [{ variant_id: v.id, qty: 10 }]);
    const after = variantBySku('TC090-A');
    expect([Number(after.current_stock), Number(after.cost_price)]).toEqual([20, 1500]);
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto('/stock?q=TC090-A');
    await expect(page.locator('tbody tr', { hasText: 'TC090-A' }).first()).toContainText('30.000');
    await ctx.close();
});

test('TC-091 [RCV-005] Kelebihan kirim wajib catatan', async ({ browser }) => {
    const v = await variant('TC091');
    const sup = await createSupplier(pembelian, 'TC091 Supplier');
    const po = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 5, cost: 100 }]);
    const a = await receiveUi(browser, po, 'TC091-A', 7);
    await expectText(a.page, 'Ada jumlah yang melebihi sisa PO (kelebihan kirim). Catatan wajib diisi.');
    await a.ctx.close();
    expect(stockOf('TC091-A')).toBe(0);
    const b = await receiveUi(browser, po, 'TC091-A', 7, 'Bonus 2 unit');
    await b.ctx.close();
    expect(Number(val('select qty_received from purchase_order_items where purchase_order_id = ?', po))).toBe(7);
    expect(val('select status from purchase_orders where id = ?', po)).toBe('received');
});

test('TC-092 [RCV-006] Varian di luar PO ditolak', async () => {
    const { variants } = await productWithVariants(admin, 'TC092 Produk', [{ sku: 'TC092-A' }, { sku: 'TC092-B' }]);
    const sup = await createSupplier(pembelian, 'TC092 Supplier');
    const po = await createPO(pembelian, sup.id, [{ variant_id: variants[0].id, qty: 5, cost: 100 }]);
    const r = await gudang.send('POST', '/stock/incoming', { received_at: day(0), warehouse: 'Gudang Utama', purchase_order_id: po, items: [{ variant_id: variants[1].id, qty: 1 }] }, { referer: `/stock/incoming?po=${po}` });
    expect(r.text).toContain('tidak ada di PO');
    expect(stockOf('TC092-B')).toBe(0);
});

test('TC-093 [RCV-007] Formulir penerimaan untuk PO draft/batal/tertutup dialihkan', async ({ browser }) => {
    const v = await variant('TC093');
    const sup = await createSupplier(pembelian, 'TC093 Supplier');
    const draft = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 1, cost: 1 }], { action: 'draft' });
    const cancelled = val("select id from purchase_orders where status = 'cancelled' limit 1");
    const closed = val("select id from purchase_orders where status = 'closed_partial' limit 1");
    expect(cancelled && closed, 'prasyarat PO batal (TC-082) & tertutup (TC-084)').toBeTruthy();
    const { ctx, page } = await pageAs(browser, 'gudang');
    const wrong = [];
    for (const id of [draft, cancelled, closed]) {
        await page.goto(`/stock/incoming?po=${id}`);
        if (!/\/goods-receipts$/.test(page.url())) wrong.push(`PO ${id}: berakhir di ${page.url()}`);
        else if (!(await page.locator('body').innerText()).includes('PO tidak ditemukan atau belum/sudah tidak bisa menerima barang.')) wrong.push(`PO ${id}: pesan tidak tampil`);
    }
    await ctx.close();
    expect(wrong, wrong.join('\n')).toEqual([]);
});

function stockInApi(data) {
    return gudang.send('POST', '/stock/incoming', { received_at: day(0), warehouse: 'Gudang Utama', ...data }, { referer: '/stock/incoming' });
}

test('TC-094 [RCV-008] Stok masuk tanpa varian ditolak', async () => {
    const r = await stockInApi({ items: [] });
    expect(r.text).toContain('Pilih minimal satu varian.');
});

test('TC-095 [RCV-009] Jumlah 0 ditolak, 1 diterima', async () => {
    const v = await variant('TC095');
    const r = await stockInApi({ items: [{ variant_id: v.id, qty: 0 }] });
    expect(r.text).toContain('Jumlah diterima minimal satu.');
    expect(stockOf('TC095-A')).toBe(0);
    await stockInApi({ items: [{ variant_id: v.id, qty: 1 }] });
    expect(stockOf('TC095-A')).toBe(1);
});

test('TC-096 [RCV-010] Supplier nonaktif atau varian nonaktif ditolak server', async () => {
    const { variants } = await productWithVariants(admin, 'TC096 Produk', [{ sku: 'TC096-A' }, { sku: 'TC096-B', status: 'inactive' }]);
    const sup = await createSupplier(pembelian, 'TC096 Supplier');
    await pembelian.send('DELETE', `/suppliers/${sup.id}`, {}, { referer: '/suppliers' });
    const r1 = await stockInApi({ supplier_id: sup.id, items: [{ variant_id: variants[0].id, qty: 2 }] });
    expect(r1.text).toContain('Supplier yang dipilih sudah tidak aktif.');
    const r2 = await stockInApi({ items: [{ variant_id: variants[1].id, qty: 2 }] });
    expect(r2.text).toContain('tidak aktif atau sudah digabung');
    expect([stockOf('TC096-A'), stockOf('TC096-B')]).toEqual([0, 0]);
});

test('TC-097 [RCV-011] Void mengurangi stok dan mencatat receipt_void', async ({ browser }) => {
    const v = await variant('TC097');
    const rid = await stockIn(gudang, [{ variant_id: v.id, qty: 8 }]);
    const { ctx, page } = await voidUi(browser, rid, 'Salah input jumlah');
    await expectText(page, 'Penerimaan dibatalkan. Stok dikembalikan. Catat ulang penerimaan yang benar jika diperlukan.');
    await ctx.close();
    expect(stockOf('TC097-A')).toBe(0);
    const last = movementsOf(v.id).at(-1);
    expect([last.movement_type, last.qty_change, last.stock_before, last.stock_after]).toEqual(['receipt_void', -8, 8, 0]);
    expect(val('select status from stock_receipts where id = ?', rid)).toBe('voided');
});

test('TC-098 [RCV-012] Void tanpa alasan ditolak; alasan, pembatal, waktu tersimpan', async ({ browser }) => {
    const v = await variant('TC098');
    const rid = await stockIn(gudang, [{ variant_id: v.id, qty: 3 }]);
    const r = await gudang.send('POST', `/stock/receipts/${rid}/void`, { void_reason: '' }, { referer: `/stock/receipts/${rid}` });
    expect(r.text).toContain('Alasan pembatalan wajib diisi.');
    expect(val('select status from stock_receipts where id = ?', rid)).toBe('posted');
    const { ctx, page } = await voidUi(browser, rid, 'Barang retur');
    await expectText(page, 'Penerimaan ini DIBATALKAN');
    await expectText(page, 'oleh Staff Gudang E2E');
    await expectText(page, 'Alasan: Barang retur');
    await ctx.close();
    expect(one('select voided_at from stock_receipts where id = ?', rid).voided_at).toBeTruthy();
});

test('TC-099 [RCV-013] Void penerimaan PO memulihkan stok, harga pokok, dan status PO', async ({ browser }) => {
    const v = variantBySku('TC090-A');
    const po2 = val('select max(r.purchase_order_id) from stock_receipts r join stock_receipt_items i on i.receipt_id = r.id where i.variant_id = ?', v.id);
    const rid = val('select id from stock_receipts where purchase_order_id = ?', po2);
    const { ctx } = await voidUi(browser, rid, 'Salah PO');
    await ctx.close();
    const after = variantBySku('TC090-A');
    expect([Number(after.current_stock), Number(after.cost_price)]).toEqual([10, 1000]);
    expect(Number(val('select qty_received from purchase_order_items where purchase_order_id = ?', po2))).toBe(0);
    expect(val('select status from purchase_orders where id = ?', po2)).toBe('ordered');
});

test('TC-100 [RCV-014] Penerimaan yang sudah dibatalkan tidak dapat dibatalkan lagi', async () => {
    const rid = val("select r.id from stock_receipts r join stock_receipt_items i on i.receipt_id = r.id join product_variants v on v.id = i.variant_id where v.sku = 'TC097-A'");
    const r = await gudang.send('POST', `/stock/receipts/${rid}/void`, { void_reason: 'ulang' }, { referer: `/stock/receipts/${rid}` });
    expect(r.text).toContain('Penerimaan ini sudah dibatalkan.');
    expect(stockOf('TC097-A')).toBe(0);
    expect(q("select id from stock_movements where reference_id = ? and movement_type = 'receipt_void'", rid).length).toBe(1);
});

test('TC-101 [RCV-015] Void ditolak bila sebagian barang sudah terjual', async ({ browser }) => {
    const v = await variant('TC101');
    const rid = await stockIn(gudang, [{ variant_id: v.id, qty: 10 }]);
    await sell(penjualan, [{ variant_id: v.id, quantity: 3 }]);
    const { ctx, page } = await voidUi(browser, rid, 'Coba batal');
    await expectText(page, 'tinggal 7, kurang dari jumlah penerimaan (10). Sebagian barang sudah keluar, gunakan stok opname.');
    await ctx.close();
    expect(stockOf('TC101-A')).toBe(7);
});

test('TC-102 [RCV-016] Void ditolak bila PO sudah ditutup', async ({ browser }) => {
    const po = val("select id from purchase_orders where status = 'closed_partial' and supplier_id = (select id from suppliers where name = 'TC083 Supplier')");
    expect(po, 'prasyarat TC-083/TC-084').toBeTruthy();
    const rid = val('select id from stock_receipts where purchase_order_id = ?', po);
    const before = stockOf('TC083-A');
    const { ctx, page } = await voidUi(browser, rid, 'Coba batal');
    await expectText(page, 'sudah ditutup/dibatalkan, penerimaannya tidak dapat dibatalkan.');
    await ctx.close();
    expect(stockOf('TC083-A')).toBe(before);
});

test('TC-103 [RCV-017] Daftar, pencarian, dan detail penerimaan', async ({ browser }) => {
    const po = val("select id from purchase_orders where supplier_id = (select id from suppliers where name = 'TC088 Supplier')");
    const rec = one('select * from stock_receipts where purchase_order_id = ? order by id limit 1', po);
    const { ctx, page } = await pageAs(browser, 'gudang');
    const problems = [];
    await page.goto(`/goods-receipts?q=${rec.receipt_no}`);
    if (!(await page.locator('tbody').innerText()).includes(rec.receipt_no)) problems.push('cari nomor IN- gagal');
    await page.goto('/goods-receipts?q=TC088+Supplier');
    if (!(await page.locator('tbody').innerText()).includes(rec.receipt_no)) problems.push('cari nama supplier gagal');
    await page.goto(`/stock/receipts/${rec.id}`);
    const body = await page.locator('body').innerText();
    for (const s of ['TC088 Supplier', 'TC088-A', '+4', 'Rp 1.000']) if (!body.includes(s)) problems.push(`detail tidak memuat "${s}"`);
    const poNo = val('select po_number from purchase_orders where id = ?', po);
    if (!body.includes(poNo)) problems.push('detail tidak memuat nomor PO');
    await ctx.close();
    expect(problems, problems.join('\n')).toEqual([]);
});
