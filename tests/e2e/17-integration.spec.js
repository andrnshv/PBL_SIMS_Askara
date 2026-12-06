// SC-22 Integrasi lintas modul — TC-197, TC-198 (docs/05 §2.20). TC-199 di 19-invariant.spec.js.
import { test, expect } from '@playwright/test';
import { Actor } from './lib/actor.js';
import { val, variantBySku, stockOf, movementsOf } from './lib/db.js';
import { USERS } from './lib/env.js';
import { pageAs } from './lib/ui.js';
import { productWithVariants, createSupplier, createPO, receivePO, sell, cancelSale, opname, stockIn } from './lib/data.js';

const ACTIVE = "from product_variants v join products p on p.id = v.product_id where v.status = 'active' and p.status = 'active' and v.merged_into_variant_id is null";

test('TC-197 [INT-001] Siklus PO → terima → jual → batal → opname konsisten', async ({ browser }) => {
    const [admin, pembelian, gudang, penjualan] = await Promise.all(['admin', 'pembelian', 'gudang', 'penjualan'].map((r) => Actor.login(USERS[r])));
    const { variants } = await productWithVariants(admin, 'TC197 Produk', [{ sku: 'TC197-A', name: 'TC197 A', reorder: 5 }]);
    const v = variants[0];
    const sup = await createSupplier(pembelian, 'TC197 Supplier');
    const po = await createPO(pembelian, sup.id, [{ variant_id: v.id, qty: 20, cost: 1000 }]);
    await receivePO(gudang, po, [{ variant_id: v.id, qty: 12 }]);
    const sid = await sell(penjualan, [{ variant_id: v.id, quantity: 9 }]);
    await cancelSale(penjualan, sid, 'Uji integrasi');
    await opname(gudang, [{ variant_id: v.id, counted: 11, note: '1 rusak' }], { action: 'finish' });
    for (const a of [admin, pembelian, gudang, penjualan]) await a.dispose();

    const problems = [];
    if (stockOf('TC197-A') !== 11) problems.push(`stok akhir ${stockOf('TC197-A')}, diharapkan 11`);
    const chain = movementsOf(v.id).map((m) => `${m.stock_before}→${m.stock_after}`);
    if (chain.join(',') !== '0→12,12→3,3→12,12→11') problems.push(`rantai riwayat ${chain.join(',')}`);
    if (val('select status from purchase_orders where id = ?', po) !== 'partial') problems.push('status PO bukan partial');
    if (Number(val('select qty_received from purchase_order_items where purchase_order_id = ?', po)) !== 12) problems.push('qty diterima PO bukan 12');

    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto('/stock?q=TC197-A');
    const stockRow = await page.locator('tbody tr', { hasText: 'TC197-A' }).first().innerText();
    if (!stockRow.includes('11.000')) problems.push(`nilai persediaan baris: ${stockRow.replace(/\s+/g, ' ')}`);
    await page.goto(`/stock/history?variant=${v.id}`);
    const rows = await page.locator('tbody tr').count();
    if (rows !== 4) problems.push(`riwayat stok tampil ${rows} baris, diharapkan 4`);
    await page.goto('/reorder?q=TC197-A');
    const rop = await page.locator('tbody tr', { hasText: 'TC197-A' }).first().innerText();
    if (!/Tersedia/i.test(rop)) problems.push(`status reorder: ${rop.replace(/\s+/g, ' ')}`);
    await page.goto(`/purchase-orders/${po}`);
    const poText = await page.locator('body').innerText();
    if (!/Diterima sebagian|partial/i.test(poText)) problems.push('halaman PO tidak berstatus diterima sebagian');
    await page.goto('/');
    const dash = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const totalStock = Number(val(`select coalesce(sum(v.current_stock),0) ${ACTIVE}`));
    if (!dash.includes(totalStock.toLocaleString('id-ID'))) problems.push(`dashboard tidak memuat total stok ${totalStock}`);
    await ctx.close();
    expect(problems, problems.join('\n')).toEqual([]);
});

test('TC-198 [INT-002] Varian hasil migrasi Accurate dapat menerima stok dan dijual', async () => {
    const v = variantBySku('TC178-A');
    expect(v, 'prasyarat TC-178').toBeTruthy();
    const gudang = await Actor.login(USERS.gudang);
    const penjualan = await Actor.login(USERS.penjualan);
    await stockIn(gudang, [{ variant_id: v.id, qty: 5 }]);
    await sell(penjualan, [{ variant_id: v.id, quantity: 2 }]);
    await gudang.dispose();
    await penjualan.dispose();
    expect(stockOf('TC178-A')).toBe(3);
    expect(Number(val("select mapped_variant_id from accurate_items where accurate_code = 'TC171-01'"))).toBe(v.id);
});
