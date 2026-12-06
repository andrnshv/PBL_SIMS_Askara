// SC-17 Dashboard — TC-181 s.d. TC-184 (docs/05 §2.17)
import { test, expect } from '@playwright/test';
import { Actor } from './lib/actor.js';
import { val } from './lib/db.js';
import { USERS, day } from './lib/env.js';
import { pageAs, expectText } from './lib/ui.js';
import { productWithVariants, stockIn, sell, cancelSale } from './lib/data.js';

const fmt = (n) => Number(n).toLocaleString('id-ID');
const ACTIVE = "from product_variants v join products p on p.id = v.product_id where v.status = 'active' and p.status = 'active' and v.merged_into_variant_id is null";

async function dashboardText(browser, query = '') {
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/${query}`);
    const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    await ctx.close();
    return text;
}

test('TC-181 [DSH-001] Kartu metrik sama dengan data modul', async ({ browser }) => {
    const exp = {
        'total produk aktif': Number(val("select count(*) from products where status = 'active'")),
        'total stok': Number(val(`select coalesce(sum(v.current_stock),0) ${ACTIVE}`)),
        menipis: Number(val(`select count(*) ${ACTIVE} and v.current_stock > 0 and v.current_stock <= coalesce(v.reorder_point,0)`)),
        habis: Number(val(`select count(*) ${ACTIVE} and v.current_stock <= 0`)),
        'item tergabung': Number(val("select count(*) from product_variants where status = 'merged' or merged_into_variant_id is not null")),
        'operasi merge': Number(val('select count(*) from product_merge_logs')),
        'total PO': Number(val('select count(*) from purchase_orders')),
    };
    const text = await dashboardText(browser);
    const missing = Object.entries(exp).filter(([, n]) => !new RegExp(`(^|[^\\d.])${fmt(n).replace(/\./g, '\\.')}([^\\d.]|$)`).test(text)).map(([k, n]) => `${k}=${fmt(n)}`);
    test.info().annotations.push({ type: 'nilai DB', description: JSON.stringify(exp) });
    expect(missing, `angka tidak ditemukan di dashboard: ${missing.join(', ')}`).toEqual([]);
});

test('TC-182 [DSH-002] Penjualan hanya dari transaksi completed; pembatalan mengurangi angka', async ({ browser }) => {
    const admin = await Actor.login(USERS.admin);
    const gudang = await Actor.login(USERS.gudang);
    const penjualan = await Actor.login(USERS.penjualan);
    const { variants } = await productWithVariants(admin, 'TC182 Produk', [{ sku: 'TC182-A', name: 'TC182 A', price: 50000 }]);
    await stockIn(gudang, [{ variant_id: variants[0].id, qty: 3 }]);
    const sid = await sell(penjualan, [{ variant_id: variants[0].id, quantity: 1 }]);
    const q = `?start=${day(0)}&end=${day(0)}`;
    const today = "status = 'completed' and date(sale_date) = date('now','localtime')";
    const before = { count: Number(val(`select count(*) from sales where ${today}`)), rev: Number(val(`select coalesce(sum(total_amount),0) from sales where ${today}`)) };
    const t1 = await dashboardText(browser, q);
    const total = Number(val('select total_amount from sales where id = ?', sid));
    await cancelSale(penjualan, sid, 'Uji dashboard');
    const t2 = await dashboardText(browser, q);
    for (const a of [admin, gudang, penjualan]) await a.dispose();
    expect(t1).toContain(fmt(before.rev));
    expect(t2).toContain(fmt(before.rev - total));
    expect(t2).toMatch(new RegExp(`\\b${before.count - 1}\\b`));
});

test('TC-183 [DSH-003] Filter tanggal: akhir < mulai dan rentang > 90 hari ditolak', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/?start=${day(0)}&end=${day(-1)}`);
    await expectText(page, 'Tanggal akhir tidak boleh sebelum tanggal mulai.');
    await page.goto(`/?start=${day(-90)}&end=${day(0)}`);
    await expectText(page, 'Rentang maksimal 90 hari.');
    const resp = await page.goto(`/?start=${day(-89)}&end=${day(0)}`);
    expect(resp.status()).toBe(200);
    await expect(page.locator('body')).not.toContainText('Rentang maksimal 90 hari.');
    await ctx.close();
});

test('TC-184 [DSH-004] Dashboard termuat < 3 detik (3 pengukuran)', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'admin');
    const times = [];
    for (let i = 0; i < 3; i++) {
        await page.goto('/', { waitUntil: 'load' });
        times.push(await page.evaluate(() => {
            const n = performance.getEntriesByType('navigation')[0];
            return Math.round(n.loadEventEnd - n.startTime);
        }));
    }
    await ctx.close();
    test.info().annotations.push({ type: 'waktu muat (ms)', description: times.join(', ') });
    for (const t of times) expect(t).toBeLessThan(3000);
});
