// SC-07 Purchase Order — TC-070 s.d. TC-086 (docs/05 §2.7)
import { test, expect } from '@playwright/test';
import { Actor, idFrom } from './lib/actor.js';
import { one, val, q, variantBySku } from './lib/db.js';
import { USERS, day } from './lib/env.js';
import { pageAs, expectText, setValue } from './lib/ui.js';
import { createSupplier, createPO, receivePO, productWithVariants, setVariantStatus } from './lib/data.js';

let admin, pembelian, gudang;
test.beforeAll(async () => {
    admin = await Actor.login(USERS.admin);
    pembelian = await Actor.login(USERS.pembelian);
    gudang = await Actor.login(USERS.gudang);
});
test.afterAll(async () => {
    for (const a of [admin, pembelian, gudang]) await a?.dispose();
});

async function setupVariant(tc, { supplier = true } = {}) {
    const { variants } = await productWithVariants(admin, `${tc} Produk`, [{ sku: `${tc}-A` }]);
    const sup = supplier ? await createSupplier(pembelian, `${tc} Supplier`) : null;
    return { v: variants[0], sup };
}

/** Isi formulir PO melalui antarmuka. rows: [{sku, qty, cost}] */
async function fillPoForm(page, supplierName, rows, { expected } = {}) {
    await page.goto('/purchase-orders/create');
    await page.locator('select[name="supplier_id"]').selectOption({ label: supplierName });
    if (expected) await setValue(page, 'input[name="expected_date"]', expected);
    for (const r of rows) {
        const optVal = await page.locator('select[x-model="pick"] option', { hasText: r.sku }).first().getAttribute('value');
        await page.locator('select[x-model="pick"]').selectOption(optVal);
        await page.getByRole('button', { name: '+ Tambah' }).click();
        const tr = page.locator('tbody tr', { hasText: r.sku }).first();
        await tr.locator('input[name$="[qty_ordered]"]').fill(String(r.qty));
        await tr.locator('input[name$="[unit_cost]"]').fill(String(r.cost));
    }
}

async function submitPo(page, label) {
    await Promise.all([page.waitForURL(/\/purchase-orders\/\d+$/), page.getByRole('button', { name: label }).click()]);
    return idFrom(page.url(), /\/purchase-orders\/(\d+)$/);
}

test('TC-070 [PO-001] PO disimpan sebagai draft dengan nomor PO-YYYYMMDD-NNN', async ({ browser }) => {
    await setupVariant('TC070');
    const { ctx, page } = await pageAs(browser, 'pembelian');
    await fillPoForm(page, 'TC070 Supplier', [{ sku: 'TC070-A', qty: 10, cost: 1000 }], { expected: day(3) });
    const id = await submitPo(page, 'Simpan Draft');
    await expectText(page, 'Draft PO disimpan.');
    await ctx.close();
    const po = one('select * from purchase_orders where id = ?', id);
    expect(po.status).toBe('draft');
    expect(po.po_number).toMatch(new RegExp(`^PO-${day(0).replace(/-/g, '')}-\\d{3}$`));
});

test('TC-071 [PO-002] PO disimpan langsung berstatus ordered', async ({ browser }) => {
    await setupVariant('TC071');
    const { ctx, page } = await pageAs(browser, 'pembelian');
    await fillPoForm(page, 'TC071 Supplier', [{ sku: 'TC071-A', qty: 5, cost: 2000 }]);
    const id = await submitPo(page, 'Simpan & Kirim');
    await expectText(page, 'PO disimpan dan ditandai Dikirim.');
    await ctx.close();
    expect(val('select status from purchase_orders where id = ?', id)).toBe('ordered');
});

function poApi(data) {
    return pembelian.send('POST', '/purchase-orders', { action: 'draft', order_date: day(0), ...data }, { referer: '/purchase-orders/create' });
}

test('TC-072 [PO-003] PO tanpa varian ditolak', async () => {
    const sup = await createSupplier(pembelian, 'TC072 Supplier');
    const r = await poApi({ supplier_id: sup.id, items: [] });
    expect(r.text).toContain('Tambahkan minimal satu varian.');
});

test('TC-073 [PO-004] Varian yang sama dua kali ditolak', async () => {
    const { v, sup } = await setupVariant('TC073');
    const r = await poApi({ supplier_id: sup.id, items: [{ variant_id: v.id, qty_ordered: 1, unit_cost: 1 }, { variant_id: v.id, qty_ordered: 2, unit_cost: 1 }] });
    expect(r.text).toContain('Varian yang sama tidak boleh dipilih dua kali.');
});

test('TC-074 [PO-005] Jumlah 0 ditolak, 1 diterima', async () => {
    const { v, sup } = await setupVariant('TC074');
    const before = Number(val('select count(*) from purchase_orders'));
    const r = await poApi({ supplier_id: sup.id, items: [{ variant_id: v.id, qty_ordered: 0, unit_cost: 100 }] });
    expect(r.text).toContain('Jumlah pesanan minimal satu.');
    expect(Number(val('select count(*) from purchase_orders'))).toBe(before);
    await poApi({ supplier_id: sup.id, items: [{ variant_id: v.id, qty_ordered: 1, unit_cost: 100 }] });
    expect(Number(val('select count(*) from purchase_orders'))).toBe(before + 1);
});

test('TC-075 [PO-006] Harga beli negatif ditolak', async () => {
    const { v, sup } = await setupVariant('TC075');
    const r = await poApi({ supplier_id: sup.id, items: [{ variant_id: v.id, qty_ordered: 1, unit_cost: -1 }] });
    expect(r.text).toContain('Harga beli tidak boleh negatif.');
});

test('TC-076 [PO-007] Estimasi tiba sebelum tanggal PO ditolak', async () => {
    const { v, sup } = await setupVariant('TC076');
    const r = await poApi({ supplier_id: sup.id, expected_date: day(-1), items: [{ variant_id: v.id, qty_ordered: 1, unit_cost: 1 }] });
    expect(r.text).toContain('Estimasi tiba tidak boleh sebelum tanggal PO.');
});

test('TC-077 [PO-008] Supplier nonaktif dan varian nonaktif ditolak server', async () => {
    const { v, sup } = await setupVariant('TC077');
    await pembelian.send('DELETE', `/suppliers/${sup.id}`, {}, { referer: '/suppliers' });
    expect(Number(val('select is_active from suppliers where id = ?', sup.id))).toBe(0);
    const before = Number(val('select count(*) from purchase_orders'));
    const r1 = await poApi({ supplier_id: sup.id, items: [{ variant_id: v.id, qty_ordered: 1, unit_cost: 1 }] });
    expect(Number(val('select count(*) from purchase_orders'))).toBe(before);
    expect(r1.text).toMatch(/supplier/i);
    const pB = one('select product_id from product_variants where id = ?', v.id).product_id;
    await admin.send('POST', `/products/${pB}/variants`, { sku: 'TC077-B', name: 'TC077 B', unit: 'pcs', selling_price: 1, reorder_point: 0, status: 'inactive' }, { referer: `/products/${pB}/variants/create` });
    const okSup = await createSupplier(pembelian, 'TC077 Supplier Aktif');
    const r2 = await poApi({ supplier_id: okSup.id, items: [{ variant_id: variantBySku('TC077-B').id, qty_ordered: 1, unit_cost: 1 }] });
    expect(r2.text).toContain('Ada varian yang tidak aktif, produk nonaktif, atau sudah digabung.');
});

async function poAction(browser, poId, label) {
    const { ctx, page } = await pageAs(browser, 'pembelian');
    await page.goto(`/purchase-orders/${poId}`);
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.getByRole('button', { name: label }).click()]);
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page };
}

test('TC-078 [PO-009] Draft dikirim menjadi ordered', async ({ browser }) => {
    const id = val("select id from purchase_orders where status = 'draft' and supplier_id = (select id from suppliers where name = 'TC070 Supplier')");
    const { ctx, page } = await poAction(browser, id, 'Kirim PO');
    await expectText(page, 'PO ditandai sebagai Dikirim.');
    await ctx.close();
    expect(val('select status from purchase_orders where id = ?', id)).toBe('ordered');
});

test('TC-079 [PO-010] Draft dengan varian yang dinonaktifkan tidak dapat dikirim', async ({ browser }) => {
    const { v, sup } = await setupVariant('TC079');
    const id = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 3, cost: 1000 }], { action: 'draft' });
    await setVariantStatus(admin, 'TC079-A', 'inactive');
    expect(variantBySku('TC079-A').status).toBe('inactive');
    const { ctx, page } = await poAction(browser, id, 'Kirim PO');
    await expectText(page, 'Ada varian atau produk pada PO ini yang sudah tidak aktif atau sudah digabung. Perbaiki draft PO sebelum mengirim.');
    await ctx.close();
    expect(val('select status from purchase_orders where id = ?', id)).toBe('draft');
});

test('TC-080 [PO-011] PO non-draft tidak dapat diubah', async ({ browser }) => {
    const id = val("select id from purchase_orders where supplier_id = (select id from suppliers where name = 'TC071 Supplier')");
    const itemsBefore = q('select variant_id, qty_ordered, unit_cost from purchase_order_items where purchase_order_id = ?', id);
    const { ctx, page } = await pageAs(browser, 'pembelian');
    await page.goto(`/purchase-orders/${id}/edit`);
    await expect(page).toHaveURL(new RegExp(`/purchase-orders/${id}$`));
    await expectText(page, 'Hanya PO berstatus Draft yang dapat diubah.');
    await ctx.close();
    const r = await pembelian.send('PUT', `/purchase-orders/${id}`, { action: 'draft', supplier_id: 1, order_date: day(0), items: [{ variant_id: itemsBefore[0].variant_id, qty_ordered: 99, unit_cost: 1 }] }, { referer: `/purchase-orders/${id}/edit` });
    expect(r.text).toContain('Hanya PO berstatus Draft yang dapat diubah.');
    expect(q('select variant_id, qty_ordered, unit_cost from purchase_order_items where purchase_order_id = ?', id)).toEqual(itemsBefore);
});

test('TC-081 [PO-012] Draft dapat dihapus, PO non-draft tidak', async ({ browser }) => {
    const { v, sup } = await setupVariant('TC081');
    const draft = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 1, cost: 1 }], { action: 'draft' });
    const no = val('select po_number from purchase_orders where id = ?', draft);
    const { ctx, page } = await poAction(browser, draft, 'Hapus');
    await expectText(page, `Draft ${no} dihapus.`);
    await ctx.close();
    expect(one('select id from purchase_orders where id = ?', draft)).toBeUndefined();
    expect(q('select id from purchase_order_items where purchase_order_id = ?', draft).length).toBe(0);
    const ordered = val("select id from purchase_orders where supplier_id = (select id from suppliers where name = 'TC071 Supplier')");
    const r = await pembelian.send('DELETE', `/purchase-orders/${ordered}`, {}, { referer: `/purchase-orders/${ordered}` });
    expect(r.text).toContain('Hanya PO berstatus Draft yang boleh dihapus. Gunakan Batalkan untuk PO lain.');
    expect(one('select id from purchase_orders where id = ?', ordered)).toBeTruthy();
});

test('TC-082 [PO-013] PO ordered tanpa penerimaan dapat dibatalkan', async ({ browser }) => {
    const { v, sup } = await setupVariant('TC082');
    const id = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 4, cost: 500 }]);
    const { ctx, page } = await poAction(browser, id, 'Batalkan PO');
    await expectText(page, 'PO dibatalkan. Stok tidak terpengaruh.');
    await ctx.close();
    expect(val('select status from purchase_orders where id = ?', id)).toBe('cancelled');
    expect(Number(variantBySku('TC082-A').current_stock)).toBe(0);
});

test('TC-083 [PO-014] PO yang sudah menerima barang tidak dapat dibatalkan', async () => {
    const { v, sup } = await setupVariant('TC083');
    const id = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 10, cost: 1000 }]);
    await receivePO(gudang, id, [{ variant_id: v.id, qty: 3 }]);
    expect(val('select status from purchase_orders where id = ?', id)).toBe('partial');
    const r = await pembelian.send('POST', `/purchase-orders/${id}/cancel`, {}, { referer: `/purchase-orders/${id}` });
    expect(r.text).toContain('PO dengan status ini tidak dapat dibatalkan.');
    expect(val('select status from purchase_orders where id = ?', id)).toBe('partial');
});

test('TC-084 [PO-015] Hanya PO partial yang dapat ditutup', async ({ browser }) => {
    const partial = val("select id from purchase_orders where supplier_id = (select id from suppliers where name = 'TC083 Supplier')");
    const { ctx, page } = await poAction(browser, partial, 'Tutup PO');
    await expectText(page, 'PO berhasil ditutup sebagian. Sisa barang tidak dapat diterima lagi.');
    await ctx.close();
    expect(val('select status from purchase_orders where id = ?', partial)).toBe('closed_partial');
    const { v, sup } = await setupVariant('TC084');
    const ordered = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 2, cost: 1 }]);
    const r = await pembelian.send('POST', `/purchase-orders/${ordered}/close`, {}, { referer: `/purchase-orders/${ordered}` });
    expect(r.text).toContain('Hanya PO berstatus Diterima Sebagian yang dapat ditutup.');
    expect(val('select status from purchase_orders where id = ?', ordered)).toBe('ordered');
});

test('TC-085 [PO-016] Pencarian, filter status/tanggal, dan kartu ringkasan PO', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'pembelian');
    const problems = [];
    const target = one("select po_number from purchase_orders where status = 'cancelled' limit 1").po_number;
    await page.goto(`/purchase-orders?q=${target}`);
    const t1 = await page.locator('tbody').innerText();
    if (!t1.includes(target)) problems.push('pencarian nomor PO tidak menemukan PO');
    await page.goto('/purchase-orders?status=cancelled&per_page=50');
    const cancelled = q("select po_number from purchase_orders where status = 'cancelled'").map((r) => r.po_number);
    const others = q("select po_number from purchase_orders where status <> 'cancelled'").map((r) => r.po_number);
    const t2 = await page.locator('tbody').innerText();
    for (const n of cancelled) if (!t2.includes(n)) problems.push(`filter status: ${n} tidak tampil`);
    for (const n of others) if (t2.includes(n)) problems.push(`filter status: ${n} seharusnya tidak tampil`);
    await page.goto(`/purchase-orders?start=${day(1)}&end=${day(2)}`);
    const t3 = await page.locator('tbody').innerText();
    if (q('select po_number from purchase_orders').some((r) => t3.includes(r.po_number))) problems.push('filter tanggal besok menampilkan PO hari ini');
    await page.goto('/purchase-orders');
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const c = (s) => Number(val('select count(*) from purchase_orders where status = ?', s));
    const expectCards = [
        `${c('draft')} draft · ${c('ordered')} dikirim · ${c('partial')} parsial`,
        `${c('received')} diterima penuh · ${c('closed_partial')} ditutup sebagian`,
    ];
    for (const s of expectCards) if (!body.includes(s)) problems.push(`kartu ringkasan tidak memuat "${s}"`);
    await ctx.close();
    expect(problems, problems.join('\n')).toEqual([]);
});

test('TC-086 [PO-017] Harga beli bawaan dari PO sah terakhir', async ({ browser }) => {
    const { v, sup } = await setupVariant('TC086');
    await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 1, cost: 1200 }], { action: 'send' });
    await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 1, cost: 9999 }], { action: 'draft' });
    const c = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 1, cost: 8888 }], { action: 'send' });
    await pembelian.send('POST', `/purchase-orders/${c}/cancel`, {}, { referer: `/purchase-orders/${c}` });
    const { ctx, page } = await pageAs(browser, 'pembelian');
    await page.goto('/purchase-orders/create');
    const optVal = await page.locator('select[x-model="pick"] option', { hasText: 'TC086-A' }).first().getAttribute('value');
    await page.locator('select[x-model="pick"]').selectOption(optVal);
    await page.getByRole('button', { name: '+ Tambah' }).click();
    const cost = await page.locator('tbody tr', { hasText: 'TC086-A' }).locator('input[name$="[unit_cost]"]').inputValue();
    await ctx.close();
    expect(Number(cost)).toBe(1200);
});
