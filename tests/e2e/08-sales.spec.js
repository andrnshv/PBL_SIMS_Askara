// SC-09 Penjualan — TC-104 s.d. TC-120 (docs/05 §2.9)
import { test, expect } from '@playwright/test';
import { Actor } from './lib/actor.js';
import { one, val, q, variantBySku, stockOf, movementsOf } from './lib/db.js';
import { USERS, day } from './lib/env.js';
import { pageAs, expectText } from './lib/ui.js';
import { productWithVariants, stockIn, sell, cancelSale, mergeVariants } from './lib/data.js';

let admin, gudang, penjualan;
test.beforeAll(async () => {
    admin = await Actor.login(USERS.admin);
    gudang = await Actor.login(USERS.gudang);
    penjualan = await Actor.login(USERS.penjualan);
});
test.afterAll(async () => {
    for (const a of [admin, gudang, penjualan]) await a?.dispose();
});

async function stocked(tc, { price = 15000, stock = 10, status = 'active', reorder = 5 } = {}) {
    const { variants } = await productWithVariants(admin, `${tc} Produk`, [{ sku: `${tc}-A`, price, reorder }]);
    if (stock > 0) await stockIn(gudang, [{ variant_id: variants[0].id, qty: stock }]);
    if (status !== 'active') {
        const v = variants[0];
        await admin.send('PUT', `/products/${v.product_id}/variants/${v.id}`, { sku: v.sku, unit: 'pcs', selling_price: price, reorder_point: reorder, status }, { referer: '/' });
    }
    return variantBySku(`${tc}-A`);
}

/** Checkout melalui antarmuka POS. */
async function posCheckout(page, sku, qty, paid) {
    await page.goto('/sales');
    await page.getByPlaceholder('Cari nama produk, varian, atau SKU...').fill(sku);
    await page.locator('article', { hasText: sku }).getByRole('button', { name: /Tambah ke keranjang/ }).click();
    for (let i = 1; i < qty; i++) await page.getByRole('button', { name: 'Tambah kuantitas' }).first().click();
    await page.locator('input[name="amount_paid"]').fill(String(paid));
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.getByRole('button', { name: 'Proses Transaksi' }).click()]);
    await page.waitForLoadState('domcontentloaded');
}

test('TC-104 [SAL-001] Checkout mengurangi stok dan mencatat pergerakan sale', async ({ browser }) => {
    const v = await stocked('TC104');
    const { ctx, page } = await pageAs(browser, 'penjualan');
    await posCheckout(page, 'TC104-A', 3, 50000);
    await expect(page.locator('body')).toContainText(/Transaksi INV-\S+ berhasil disimpan\./);
    await ctx.close();
    expect(stockOf('TC104-A')).toBe(7);
    const last = movementsOf(v.id).at(-1);
    expect([last.movement_type, last.qty_change, last.stock_before, last.stock_after, last.reference_type]).toEqual(['sale', -3, 10, 7, 'sale']);
    expect(val('select invoice_no from sales where id = ?', last.reference_id)).toMatch(/^INV-/);
});

test('TC-105 [SAL-002] Pajak 11%, pembulatan Rp100, total, dan kembalian', async ({ browser }) => {
    const v = await stocked('TC105', { price: 12345, stock: 5 });
    const { ctx, page } = await pageAs(browser, 'penjualan');
    await posCheckout(page, 'TC105-A', 1, 20000);
    const sale = one('select s.* from sales s join sale_items i on i.sale_id = s.id where i.variant_id = ? order by s.id desc', v.id);
    await page.goto(`/sales/history/${sale.id}`);
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    await ctx.close();
    expect([sale.subtotal_amount, sale.tax_amount, sale.rounding_amount, sale.total_amount, sale.amount_paid, sale.change_amount].map(Number)).toEqual([12345, 1358, -3, 13700, 20000, 6300]);
    for (const s of ['12.345', '1.358', '13.700', '20.000', '6.300']) expect(body, `detail memuat ${s}`).toContain(s);
});

function saleApi(items, paid = 1000000) {
    return penjualan.send('POST', '/sales', { amount_paid: paid, items }, { referer: '/sales' });
}

test('TC-106 [SAL-003] Jumlah melebihi stok ditolak', async () => {
    const v = await stocked('TC106', { stock: 2 });
    const before = Number(val('select count(*) from sales'));
    const r = await saleApi([{ variant_id: v.id, quantity: 3 }]);
    expect(r.text).toContain('Stok TC106 Produk - TC106-A tidak mencukupi. Stok tersedia: 2.');
    expect(stockOf('TC106-A')).toBe(2);
    expect(Number(val('select count(*) from sales'))).toBe(before);
});

test('TC-107 [SAL-004] Uang kurang dari total ditolak', async () => {
    const v = variantBySku('TC105-A');
    const before = stockOf('TC105-A');
    const r = await saleApi([{ variant_id: v.id, quantity: 1 }], 13000);
    expect(r.text).toContain('Uang diterima kurang dari total (Rp13.700).');
    expect(stockOf('TC105-A')).toBe(before);
});

test('TC-108 [SAL-005] Keranjang kosong ditolak', async () => {
    const r = await saleApi([]);
    expect(r.text).toContain('Keranjang penjualan masih kosong.');
});

test('TC-109 [SAL-006] Jumlah 0 ditolak', async () => {
    const v = variantBySku('TC104-A');
    const r = await saleApi([{ variant_id: v.id, quantity: 0 }]);
    expect(r.text).toContain('Kuantitas minimal satu.');
});

test('TC-110 [SAL-007] Varian nonaktif ditolak server', async () => {
    const v = await stocked('TC110', { stock: 5, status: 'inactive' });
    expect(v.status).toBe('inactive');
    const r = await saleApi([{ variant_id: v.id, quantity: 1 }]);
    expect(r.text).toContain('Produk TC110 Produk tidak aktif.');
    expect(stockOf('TC110-A')).toBe(5);
});

test('TC-111 [SAL-008] Menjual seluruh stok diterima dan stok menjadi 0', async ({ browser }) => {
    await stocked('TC111', { stock: 5 });
    const { ctx, page } = await pageAs(browser, 'penjualan');
    await posCheckout(page, 'TC111-A', 5, 200000);
    await expect(page.locator('body')).toContainText(/berhasil disimpan/);
    await ctx.close();
    expect(stockOf('TC111-A')).toBe(0);
});

test('TC-112 [SAL-009] Harga dan total dihitung server, bukan dari permintaan', async () => {
    const v = await stocked('TC112', { price: 10000, stock: 5 });
    const r = await penjualan.send('POST', '/sales', { amount_paid: 20000, total_amount: 1, items: [{ variant_id: v.id, quantity: 1, unit_price: 1 }] }, { referer: '/sales' });
    expect(r.text).toMatch(/berhasil disimpan/);
    const sale = one('select s.* from sales s join sale_items i on i.sale_id = s.id where i.variant_id = ?', v.id);
    expect(Number(val('select unit_price from sale_items where sale_id = ?', sale.id))).toBe(10000);
    expect(Number(sale.total_amount)).toBe(11100);
});

test('TC-113 [SAL-010] Riwayat: pencarian invoice/kasir, filter tanggal, urutan', async ({ browser }) => {
    const inv104 = val("select s.invoice_no from sales s join sale_items i on i.sale_id = s.id join product_variants v on v.id = i.variant_id where v.sku = 'TC104-A'");
    const { ctx, page } = await pageAs(browser, 'penjualan');
    const problems = [];
    await page.goto(`/sales/history?q=${inv104}`);
    if (!(await page.locator('tbody').innerText()).includes(inv104)) problems.push('cari invoice gagal');
    await page.goto('/sales/history?q=Staff+Penjualan+E2E&per_page=50');
    if (!(await page.locator('tbody').innerText()).includes(inv104)) problems.push('cari kasir gagal');
    await page.goto(`/sales/history?start=${day(1)}&end=${day(1)}`);
    if ((await page.locator('tbody').innerText()).includes(inv104)) problems.push('filter tanggal besok memuat transaksi hari ini');
    await page.goto(`/sales/history?start=${day(0)}&end=${day(0)}&sort=tertinggi&per_page=50`);
    const top = val("select invoice_no from sales where date(sale_date) = date('now','localtime') order by total_amount desc, id desc limit 1");
    const firstRow = await page.locator('tbody tr').first().innerText();
    if (!firstRow.includes(top)) problems.push(`urutan tertinggi: baris pertama bukan ${top}`);
    await ctx.close();
    expect(problems, problems.join('\n')).toEqual([]);
});

test('TC-114 [SAL-011] Ringkasan riwayat tidak menghitung transaksi batal', async ({ browser }) => {
    const v = await stocked('TC114', { price: 20000, stock: 10 });
    await sell(penjualan, [{ variant_id: v.id, quantity: 1 }]);
    const b = await sell(penjualan, [{ variant_id: v.id, quantity: 2 }]);
    await cancelSale(penjualan, b, 'Uji ringkasan');
    const { ctx, page } = await pageAs(browser, 'penjualan');
    await page.goto(`/sales/history?start=${day(0)}&end=${day(0)}&per_page=50`);
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    await ctx.close();
    const revenue = Number(val("select sum(total_amount) from sales where status = 'completed' and date(sale_date) = date('now','localtime')"));
    const count = Number(val("select count(*) from sales where status = 'completed' and date(sale_date) = date('now','localtime')"));
    const invB = val('select invoice_no from sales where id = ?', b);
    expect(body).toContain(revenue.toLocaleString('id-ID'));
    expect(body).toMatch(new RegExp(`\\b${count}\\b`));
    expect(body).toContain(invB);
});

test('TC-115 [SAL-012] Detail transaksi menampilkan rincian lengkap', async ({ browser }) => {
    const sale = one("select s.* from sales s join sale_items i on i.sale_id = s.id join product_variants v on v.id = i.variant_id where v.sku = 'TC105-A'");
    const { ctx, page } = await pageAs(browser, 'penjualan');
    await page.goto(`/sales/history/${sale.id}`);
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    await ctx.close();
    for (const s of ['TC105 Produk', 'TC105-A', '12.345', '1.358', '13.700', '20.000', '6.300', 'Staff Penjualan E2E', sale.invoice_no]) expect(body, s).toContain(s);
    expect(body).toMatch(/Pembulatan/i);
    expect(body).toMatch(/Selesai|completed/i);
});

async function cancelUi(browser, saleId, reason) {
    const { ctx, page } = await pageAs(browser, 'penjualan');
    await page.goto(`/sales/history/${saleId}`);
    await page.getByRole('button', { name: 'Batalkan Transaksi' }).click();
    await page.locator('textarea[name="cancel_reason"]').fill(reason);
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.locator('form[action$="/cancel"] button[type="submit"]').click()]);
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page };
}

const sale104 = () => Number(val("select s.id from sales s join sale_items i on i.sale_id = s.id join product_variants v on v.id = i.variant_id where v.sku = 'TC104-A' order by s.id limit 1"));

test('TC-116 [SAL-013] Pembatalan mengembalikan stok dan mencatat sale_cancel', async ({ browser }) => {
    const id = sale104();
    const { ctx, page } = await cancelUi(browser, id, 'Pelanggan membatalkan');
    await expectText(page, 'Transaksi berhasil dibatalkan dan stok dikembalikan.');
    await ctx.close();
    expect(stockOf('TC104-A')).toBe(10);
    const last = movementsOf(variantBySku('TC104-A').id).at(-1);
    expect([last.movement_type, last.qty_change, last.stock_before, last.stock_after]).toEqual(['sale_cancel', 3, 7, 10]);
});

test('TC-117 [SAL-014] Alasan pembatalan 4 karakter ditolak, 5 diterima', async () => {
    const v = await stocked('TC117', { stock: 3 });
    const id = await sell(penjualan, [{ variant_id: v.id, quantity: 1 }]);
    const r1 = await cancelSale(penjualan, id, 'abcd');
    expect(r1.text).toContain('Alasan pembatalan minimal 5 karakter.');
    expect(val('select status from sales where id = ?', id)).toBe('completed');
    await cancelSale(penjualan, id, 'abcde');
    expect(val('select status from sales where id = ?', id)).toBe('cancelled');
});

test('TC-118 [SAL-015] Transaksi yang sudah dibatalkan tidak dapat dibatalkan lagi', async () => {
    const id = sale104();
    const r = await cancelSale(penjualan, id, 'Batal ulang');
    expect(stockOf('TC104-A')).toBe(10);
    expect(q("select id from stock_movements where reference_id = ? and movement_type = 'sale_cancel'", id).length).toBe(1);
    expect.soft(r.text, 'pesan penolakan tampil di halaman').toContain('Transaksi ini sudah dibatalkan.');
});

test('TC-119 [SAL-016] Detail menampilkan status, alasan, pembatal, dan waktu pembatalan', async ({ browser }) => {
    const id = sale104();
    const s = one('select * from sales where id = ?', id);
    const { ctx, page } = await pageAs(browser, 'penjualan');
    await page.goto(`/sales/history/${id}`);
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    await ctx.close();
    expect(body).toMatch(/Dibatalkan/i);
    expect(body).toContain('Pelanggan membatalkan');
    expect(body).toContain('Staff Penjualan E2E');
    const d = new Date(s.cancelled_at.replace(' ', 'T'));
    const p = (n) => String(n).padStart(2, '0');
    expect(body, 'waktu pembatalan').toMatch(new RegExp(`${p(d.getDate())}.{1,12}${d.getFullYear()}`));
});

test('TC-120 [SAL-017] Pembatalan setelah merge mengembalikan stok ke varian tujuan', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC120 Produk', [{ sku: 'TC120-A', name: 'TC120 A' }, { sku: 'TC120-B', name: 'TC120 B' }]);
    const [A, B] = variants;
    await stockIn(gudang, [{ variant_id: A.id, qty: 5 }, { variant_id: B.id, qty: 4 }]);
    const sid = await sell(penjualan, [{ variant_id: A.id, quantity: 2 }]);
    await mergeVariants(admin, product.id, B.id, [A.id], 'Uji TC-120');
    expect([stockOf('TC120-A'), stockOf('TC120-B'), variantBySku('TC120-A').status]).toEqual([0, 7, 'merged']);
    const { ctx, page } = await cancelUi(browser, sid, 'Batal setelah merge');
    await expectText(page, 'Transaksi berhasil dibatalkan dan stok dikembalikan.');
    await ctx.close();
    expect([stockOf('TC120-A'), stockOf('TC120-B'), variantBySku('TC120-A').status]).toEqual([0, 9, 'merged']);
    const last = movementsOf(B.id).at(-1);
    expect([last.movement_type, last.qty_change]).toEqual(['sale_cancel', 2]);
});
