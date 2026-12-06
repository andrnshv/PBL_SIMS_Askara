// SC-02 Hak Akses — TC-020 s.d. TC-032 (docs/05 §2.2)
import { test, expect } from '@playwright/test';
import { Actor } from './lib/actor.js';
import { one, val, stockOf } from './lib/db.js';
import { USERS, BASE } from './lib/env.js';
import { pageAs } from './lib/ui.js';
import { createProduct, createVariant, productWithVariants, stockIn, createSupplier, createPO, receivePO } from './lib/data.js';

const UMUM = ['/', '/profile', '/products', '/stock', '/stock/history', '/reorder', '/stock/opname'];

async function matrix(role, allowed, denied) {
    const a = await Actor.login(USERS[role]);
    const wrong = [];
    for (const url of allowed) {
        const r = await a.get(url, { follow: false });
        if (r.status !== 200) wrong.push(`${url} diharapkan 200, aktual ${r.status}`);
    }
    for (const url of denied) {
        const r = await a.get(url, { follow: false });
        if (r.status !== 403) wrong.push(`${url} diharapkan 403, aktual ${r.status}`);
    }
    await a.dispose();
    expect(wrong, wrong.join('\n')).toEqual([]);
}

test('TC-020 [RBAC-001] Matriks akses Staff Penjualan', async () => {
    await matrix(
        'penjualan',
        [...UMUM, '/sales', '/sales/history'],
        ['/products/create', '/signup', '/stock/incoming', '/goods-receipts', '/purchase-orders', '/purchase-orders/create', '/suppliers', '/accurate-migration', '/stock/opname/create'],
    );
});

test('TC-021 [RBAC-002] Matriks akses Staff Gudang', async () => {
    await matrix(
        'gudang',
        [...UMUM, '/stock/incoming', '/goods-receipts', '/stock/opname/create', '/accurate-migration'],
        ['/sales', '/sales/history', '/purchase-orders', '/suppliers', '/products/create', '/signup'],
    );
});

test('TC-022 [RBAC-003] Matriks akses Staff Pembelian', async () => {
    await matrix(
        'pembelian',
        [...UMUM, '/purchase-orders', '/purchase-orders/create', '/suppliers', '/stock/incoming', '/goods-receipts'],
        ['/sales', '/stock/opname/create', '/accurate-migration', '/products/create', '/signup'],
    );
});

const SEMUA = [
    ...UMUM, '/sales', '/sales/history', '/products/create', '/signup', '/stock/incoming', '/goods-receipts',
    '/purchase-orders', '/purchase-orders/create', '/suppliers', '/suppliers/create', '/accurate-migration', '/stock/opname/create',
];

test('TC-023 [RBAC-004] Admin mendapat 200 untuk seluruh halaman bisnis', async () => {
    await matrix('admin', SEMUA, []);
});

test('TC-024 [RBAC-005] Tamu diarahkan ke halaman masuk', async () => {
    const g = await Actor.guest();
    const wrong = [];
    for (const url of SEMUA) {
        const r = await g.get(url, { follow: false });
        if (r.status !== 302 || !/\/login$/.test(r.location || '')) wrong.push(`${url}: ${r.status} → ${r.location}`);
    }
    await g.dispose();
    expect(wrong, wrong.join('\n')).toEqual([]);
});

test('TC-025 [RBAC-006] Menu sidebar sesuai peran dan tidak ada tautan menu yang 403', async ({ browser }) => {
    const expectations = {
        penjualan: { has: ['Transaksi Penjualan', 'Riwayat Penjualan'], not: ['Stok Masuk', 'Supplier', 'Migrasi Accurate', 'Tambah Akun'] },
        gudang: { has: ['Stok Masuk', 'Penerimaan Barang', 'Migrasi Accurate'], not: ['Transaksi Penjualan', 'Supplier', 'Tambah Akun'] },
        pembelian: { has: ['Stok Masuk', 'Penerimaan Barang', 'Pembelian', 'Supplier'], not: ['Transaksi Penjualan', 'Migrasi Accurate', 'Tambah Akun'] },
        admin: { has: ['Transaksi Penjualan', 'Stok Masuk', 'Supplier', 'Migrasi Accurate', 'Tambah Akun'], not: [] },
    };
    const problems = [];
    for (const [role, exp] of Object.entries(expectations)) {
        const { ctx, page } = await pageAs(browser, role);
        await page.goto('/');
        const sidebar = page.locator('aside').first();
        const text = await sidebar.innerText();
        // Submenu boleh tersembunyi (dropdown); periksa juga teks di DOM.
        const dom = await sidebar.textContent();
        for (const m of exp.has) if (!dom.includes(m)) problems.push(`${role}: menu "${m}" tidak ada`);
        for (const m of exp.not) if (dom.includes(m)) problems.push(`${role}: menu "${m}" seharusnya tidak ada`);
        const hrefs = await sidebar.locator('a[href]').evaluateAll((as) => [...new Set(as.map((a) => a.href))]);
        for (const href of hrefs.filter((h) => h.startsWith(BASE))) {
            const r = await page.request.get(href, { maxRedirects: 0, failOnStatusCode: false });
            if (r.status() === 403) problems.push(`${role}: tautan menu ${href} menghasilkan 403`);
        }
        test.info().annotations.push({ type: `menu ${role}`, description: text.replace(/\s+/g, ' ').slice(0, 300) });
        await ctx.close();
    }
    expect(problems, problems.join('\n')).toEqual([]);
});

test.describe('TS-12 & TS-13 dengan data', () => {
    let admin, gudang, pembelian, penjualan;
    test.beforeAll(async () => {
        admin = await Actor.login(USERS.admin);
        gudang = await Actor.login(USERS.gudang);
        pembelian = await Actor.login(USERS.pembelian);
        penjualan = await Actor.login(USERS.penjualan);
    });
    test.afterAll(async () => {
        for (const a of [admin, gudang, pembelian, penjualan]) await a?.dispose();
    });

    test('TC-026 [RBAC-007] Penjualan di Riwayat Stok tidak melihat tautan penerimaan', async ({ browser }) => {
        const { variants } = await productWithVariants(admin, 'TC026 Produk', [{ sku: 'TC026-A' }]);
        const rid = await stockIn(gudang, [{ variant_id: variants[0].id, qty: 3 }]);
        const no = val('select receipt_no from stock_receipts where id = ?', rid);
        const { ctx, page } = await pageAs(browser, 'penjualan');
        await page.goto(`/stock/history?q=${encodeURIComponent(no)}`);
        await expect(page.locator('body')).toContainText(no);
        await expect(page.locator(`a:has-text("${no}")`)).toHaveCount(0);
        await ctx.close();
    });

    test('TC-027 [RBAC-008] Penjualan di Daftar Stok tidak melihat tombol Catat Stok Masuk', async ({ browser }) => {
        const { ctx, page } = await pageAs(browser, 'penjualan');
        await page.goto('/stock');
        await expect(page.getByText('Catat Stok Masuk')).toHaveCount(0);
        await ctx.close();
    });

    test('TC-028 [RBAC-009] Gudang di halaman penerimaan tidak melihat tautan ke Purchase Order', async ({ browser }) => {
        const { variants } = await productWithVariants(admin, 'TC028 Produk', [{ sku: 'TC028-A' }]);
        const sup = await createSupplier(pembelian, 'TC028 Supplier');
        const po = await createPO(pembelian, sup.id, [{ variant_id: variants[0].id, qty: 5, cost: 1000 }]);
        const rid = await receivePO(gudang, po, [{ variant_id: variants[0].id, qty: 5 }]);
        const { ctx, page } = await pageAs(browser, 'gudang');
        const problems = [];
        for (const url of ['/goods-receipts', `/stock/receipts/${rid}`]) {
            await page.goto(url);
            const hrefs = await page.locator('main a[href], header a[href], nav a[href]').evaluateAll((as) => as.map((a) => a.href));
            for (const h of hrefs.filter((x) => x.includes('/purchase-orders'))) problems.push(`${url}: tautan ke ${h}`);
        }
        await ctx.close();
        expect(problems, problems.join('\n')).toEqual([]);
    });

    test('TC-029 [RBAC-010] Penjualan PUT /reorder ditolak', async () => {
        const v = (await productWithVariants(admin, 'TC029 Produk', [{ sku: 'TC029-A', reorder: 5 }])).variants[0];
        const r = await penjualan.send('PUT', '/reorder', { items: { [v.id]: { reorder_point: 99 } } }, { referer: '/reorder', follow: false });
        expect(r.status).toBe(403);
        expect(Number(val('select reorder_point from product_variants where id = ?', v.id))).toBe(5);
    });

    test('TC-030 [RBAC-011] Gudang DELETE produk ditolak', async () => {
        const p = await createProduct(admin, 'TC030 Produk');
        const r = await gudang.send('DELETE', `/products/${p.id}`, {}, { referer: `/products/${p.id}`, follow: false });
        expect(r.status).toBe(403);
        expect(one('select id from products where id = ?', p.id)).toBeTruthy();
    });

    test('TC-031 [RBAC-012] Pembelian PATCH rename ditolak', async () => {
        const p = await createProduct(admin, 'TC031 Produk');
        const logs = Number(val('select count(*) from product_rename_logs'));
        const r = await pembelian.send('PATCH', `/products/${p.id}/rename`, { name: 'TC031 Diubah' }, { referer: `/products/${p.id}`, follow: false });
        expect(r.status).toBe(403);
        expect(val('select name from products where id = ?', p.id)).toBe('TC031 Produk');
        expect(Number(val('select count(*) from product_rename_logs'))).toBe(logs);
    });

    test('TC-032 [RBAC-013] Penjualan POST void penerimaan ditolak', async () => {
        const v = (await productWithVariants(admin, 'TC032 Produk', [{ sku: 'TC032-A' }])).variants[0];
        const rid = await stockIn(gudang, [{ variant_id: v.id, qty: 5 }]);
        const r = await penjualan.send('POST', `/stock/receipts/${rid}/void`, { void_reason: 'uji akses' }, { referer: '/stock/history', follow: false });
        expect(r.status).toBe(403);
        expect(val('select status from stock_receipts where id = ?', rid)).toBe('posted');
        expect(stockOf('TC032-A')).toBe(5);
    });
});
