// SC-04 Produk & SC-05 Varian — TC-038 s.d. TC-058 (kecuali TC-048, TC-059, TC-060 yang bergantung pada
// TC-151/TC-158 dan dijalankan di 10-rename-merge.spec.js). docs/05 §2.4–2.5
import { test, expect } from '@playwright/test';
import { Actor } from './lib/actor.js';
import { one, val, q, variantBySku, productByName, stockOf } from './lib/db.js';
import { USERS } from './lib/env.js';
import { pageAs, expectText, fill, submitFormWith } from './lib/ui.js';
import { createProduct, createVariant, productWithVariants, stockIn } from './lib/data.js';

let admin, gudang;
test.beforeAll(async () => {
    admin = await Actor.login(USERS.admin);
    gudang = await Actor.login(USERS.gudang);
});
test.afterAll(async () => {
    await admin?.dispose();
    await gudang?.dispose();
});

// ---------------- SC-04 Produk ----------------

test('TC-038 [PRD-001] Admin menambah produk dan produk tampil di daftar', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto('/products/create');
    await fill(page, { name: 'TC038 Gerinda Tangan', category: 'Perkakas', description: 'Uji', status: 'active' });
    await submitFormWith(page, 'description');
    await expect(page).toHaveURL(/\/products(\?.*)?$/);
    await expectText(page, 'Produk "TC038 Gerinda Tangan" berhasil ditambahkan.');
    await page.goto('/products?q=TC038');
    await expectText(page, 'TC038 Gerinda Tangan');
    await ctx.close();
});

test('TC-039 [PRD-002] Nama produk kosong ditolak', async () => {
    const before = Number(val('select count(*) from products'));
    const r = await admin.send('POST', '/products', { name: '   ', category: '', status: 'active' }, { referer: '/products/create' });
    expect(r.text).toContain('Nama produk wajib diisi.');
    expect(Number(val('select count(*) from products'))).toBe(before);
});

test('TC-040 [PRD-003] Nama produk yang sudah terdaftar ditolak', async ({ browser }) => {
    const before = Number(val('select count(*) from products'));
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto('/products/create');
    await fill(page, { name: 'TC038 Gerinda Tangan', status: 'active' });
    await submitFormWith(page, 'description');
    await expectText(page, 'Nama produk sudah terdaftar.');
    expect(Number(val('select count(*) from products'))).toBe(before);
    await ctx.close();
});

test('TC-041 [PRD-004] Nama 255 karakter diterima, 256 ditolak', async () => {
    const n255 = 'TC041' + 'A'.repeat(250);
    const n256 = 'TC041' + 'B'.repeat(251);
    await admin.send('POST', '/products', { name: n255, status: 'active' }, { referer: '/products/create' });
    expect(productByName(n255)).toBeTruthy();
    const r = await admin.send('POST', '/products', { name: n256, status: 'active' }, { referer: '/products/create' });
    expect(r.text).toContain('Nama produk maksimal 255 karakter.');
    expect(productByName(n256)).toBeUndefined();
});

test('TC-042 [PRD-005] Ubah produk tidak mengubah nama', async ({ browser }) => {
    const p = await createProduct(admin, 'TC042 Produk', { category: 'Awal', description: 'awal' });
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/products/${p.id}/edit`);
    await fill(page, { category: 'TC042Kat', description: 'Deskripsi baru', status: 'inactive' });
    await submitFormWith(page, 'description');
    await expectText(page, 'Produk "TC042 Produk" berhasil diperbarui.');
    await ctx.close();
    await admin.send('PUT', `/products/${p.id}`, { name: 'TC042 Susupan', category: 'TC042Kat', description: 'Deskripsi baru', status: 'inactive' }, { referer: `/products/${p.id}/edit` });
    const after = one('select * from products where id = ?', p.id);
    expect(after.name).toBe('TC042 Produk');
    expect([after.category, after.description, after.status]).toEqual(['TC042Kat', 'Deskripsi baru', 'inactive']);
});

test('TC-043 [PRD-006] Produk nonaktif hilang dari penjualan, stok, stok masuk, dan PO', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC043 Produk', [{ sku: 'TC043-A' }]);
    await stockIn(gudang, [{ variant_id: variants[0].id, qty: 10 }]);
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/products/${product.id}/edit`);
    await fill(page, { status: 'inactive' });
    await submitFormWith(page, 'description');
    expect(val('select status from products where id = ?', product.id)).toBe('inactive');
    const found = [];
    for (const url of ['/sales', '/stock', '/stock/incoming', '/purchase-orders/create']) {
        await page.goto(url);
        if ((await page.content()).includes('TC043-A')) found.push(url);
    }
    await ctx.close();
    expect(found, `TC043-A masih muncul di: ${found.join(', ')}`).toEqual([]);
});

test('TC-044 [PRD-007] Produk tanpa transaksi dapat dihapus', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC044 Produk', [{ sku: 'TC044-A' }]);
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/products/${product.id}`);
    await page.locator('button[\\@click="confirmDeleteProduct = true"]').click();
    await page.getByRole('button', { name: 'Ya, Hapus' }).first().click();
    await page.waitForLoadState('domcontentloaded');
    await expectText(page, 'Produk "TC044 Produk" berhasil dihapus.');
    await ctx.close();
    expect(one('select id from products where id = ?', product.id)).toBeUndefined();
    expect(variantBySku('TC044-A')).toBeUndefined();
    expect(variants.length).toBe(1);
});

test('TC-045 [PRD-008] Produk bertransaksi ditolak dihapus', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC045 Produk', [{ sku: 'TC045-A' }]);
    await stockIn(gudang, [{ variant_id: variants[0].id, qty: 3 }]);
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/products/${product.id}`);
    await page.locator('button[\\@click="confirmDeleteProduct = true"]').click();
    await page.getByRole('button', { name: 'Ya, Hapus' }).first().click();
    await page.waitForLoadState('domcontentloaded');
    await expectText(page, 'Produk "TC045 Produk" tidak dapat dihapus karena variannya sudah memiliki stok atau riwayat transaksi. Ubah statusnya menjadi Tidak Aktif lewat menu Edit.');
    await ctx.close();
    expect(one('select id from products where id = ?', product.id)).toBeTruthy();
    expect(stockOf('TC045-A')).toBe(3);
    expect(q('select id from stock_movements where variant_id = ?', variants[0].id).length).toBe(1);
});

test('TC-046 [PRD-009] Pencarian nama produk, nama varian, SKU, dan filter kategori', async ({ browser }) => {
    const p = await createProduct(admin, 'TC046 Mesin Bor', { category: 'TC046Kat' });
    await createVariant(admin, p.id, { sku: 'TC046-SKU', name: 'Ukuran Kecil' });
    const { ctx, page } = await pageAs(browser, 'admin');
    const misses = [];
    for (const url of ['/products?q=TC046+Mesin', '/products?q=Ukuran+Kecil', '/products?q=TC046-SKU', '/products?category=TC046Kat']) {
        await page.goto(url);
        if (!(await page.locator('body').innerText()).includes('TC046 Mesin Bor')) misses.push(url);
    }
    await ctx.close();
    expect(misses, misses.join(', ')).toEqual([]);
});

test('TC-047 [PRD-010] Kata kunci % dan _ tidak menampilkan seluruh produk', async ({ browser }) => {
    const total = Number(val('select count(*) from products'));
    const { ctx, page } = await pageAs(browser, 'admin');
    const results = {};
    for (const kw of ['%', '_']) {
        await page.goto(`/products?per_page=50&q=${encodeURIComponent(kw)}`);
        const names = q("select name from products where name like 'TC%'").map((r) => r.name);
        const body = await page.locator('body').innerText();
        results[kw] = names.filter((n) => body.includes(n)).length;
    }
    await ctx.close();
    test.info().annotations.push({ type: 'catatan PK-03', description: `Total produk ${total}; produk TC tampil: %=${results['%']}, _=${results['_']}. SqlHelper::likePattern() tidak meng-escape pada SQLite.` });
    expect(results['%'], 'kata kunci % menampilkan produk yang namanya tidak mengandung %').toBe(0);
    expect(results['_'], 'kata kunci _ menampilkan produk yang namanya tidak mengandung _').toBe(0);
});

// ---------------- SC-05 Varian ----------------

test('TC-049 [VAR-001] Admin menambah varian tanpa foto, stok awal 0', async ({ browser }) => {
    const p = await createProduct(admin, 'TC049 Produk');
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/products/${p.id}/variants/create`);
    await fill(page, { sku: 'TC049-A', name: 'Ukuran 4 inch', unit: 'pcs', selling_price: 15000, reorder_point: 5, status: 'active' });
    await submitFormWith(page, 'reorder_point');
    await expect(page).toHaveURL(new RegExp(`/products/${p.id}$`));
    await expectText(page, 'Varian "Ukuran 4 inch" berhasil ditambahkan.');
    await expectText(page, 'TC049-A');
    await ctx.close();
    expect(stockOf('TC049-A')).toBe(0);
});

async function variantFormUi(browser, productId, values) {
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/products/${productId}/variants/create`);
    await fill(page, { unit: 'pcs', selling_price: 1000, reorder_point: 1, status: 'active', ...values });
    await submitFormWith(page, 'reorder_point');
    return { ctx, page };
}

test('TC-050 [VAR-002] SKU yang sudah dipakai ditolak', async ({ browser }) => {
    const p = productByName('TC049 Produk');
    const { ctx, page } = await variantFormUi(browser, p.id, { sku: 'TC049-A', name: 'TC050 Lain' });
    await expectText(page, 'SKU sudah digunakan oleh varian lain.');
    await ctx.close();
});

test('TC-051 [VAR-003] Nama varian ganda dalam produk sama ditolak, di produk lain diterima', async ({ browser }) => {
    const p49 = productByName('TC049 Produk');
    const a = await variantFormUi(browser, p49.id, { sku: 'TC051-A', name: 'Ukuran 4 inch' });
    await expectText(a.page, 'Nama varian sudah dipakai di produk ini.');
    await a.ctx.close();
    const p51 = await createProduct(admin, 'TC051 Produk');
    const b = await variantFormUi(browser, p51.id, { sku: 'TC051-B', name: 'Ukuran 4 inch' });
    await expectText(b.page, 'Varian "Ukuran 4 inch" berhasil ditambahkan.');
    await b.ctx.close();
});

async function apiVariant(productId, values) {
    return admin.send(
        'POST',
        `/products/${productId}/variants`,
        { sku: 'X', name: 'X', unit: 'pcs', selling_price: 1000, reorder_point: 1, status: 'active', ...values },
        { referer: `/products/${productId}/variants/create` },
    );
}

test('TC-052 [VAR-004] Harga jual negatif ditolak', async () => {
    const p = productByName('TC049 Produk');
    const r = await apiVariant(p.id, { sku: 'TC052-A', name: 'TC052', selling_price: -1 });
    expect(r.text).toContain('Harga jual tidak boleh negatif.');
    expect(variantBySku('TC052-A')).toBeUndefined();
});

test('TC-053 [VAR-005] Reorder point negatif atau pecahan ditolak', async () => {
    const p = productByName('TC049 Produk');
    const r1 = await apiVariant(p.id, { sku: 'TC053-A', name: 'TC053a', reorder_point: -1 });
    expect(r1.text).toContain('Reorder point tidak boleh negatif.');
    const r2 = await apiVariant(p.id, { sku: 'TC053-B', name: 'TC053b', reorder_point: 2.5 });
    expect(r2.text).toContain('Reorder point harus berupa bilangan bulat.');
});

test('TC-054 [VAR-006] Satuan kosong ditolak', async () => {
    const p = productByName('TC049 Produk');
    const r = await apiVariant(p.id, { sku: 'TC054-A', name: 'TC054', unit: '' });
    expect(r.text).toContain('Satuan wajib diisi.');
});

test('TC-055 [VAR-007] Formulir ubah varian dapat disimpan', async ({ browser }) => {
    const v = variantBySku('TC049-A');
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/products/${v.product_id}/variants/${v.id}/edit`);
    await fill(page, { selling_price: 16000, reorder_point: 7 });
    await submitFormWith(page, 'reorder_point');
    await expectText(page, 'Varian produk berhasil diperbarui.');
    await ctx.close();
    const after = variantBySku('TC049-A');
    expect([Number(after.selling_price), Number(after.reorder_point)]).toEqual([16000, 7]);
});

test('TC-056 [VAR-008] PUT varian dengan name & current_stock disisipkan tidak mengubah keduanya', async () => {
    const { variants } = await productWithVariants(admin, 'TC056 Produk', [{ sku: 'TC056-A', name: 'Nama Asli' }]);
    await stockIn(gudang, [{ variant_id: variants[0].id, qty: 4 }]);
    const v = variantBySku('TC056-A');
    const logs = Number(val('select count(*) from product_rename_logs'));
    const r = await admin.send(
        'PUT',
        `/products/${v.product_id}/variants/${v.id}`,
        { sku: v.sku, unit: v.unit, selling_price: v.selling_price, reorder_point: v.reorder_point, status: 'active', name: 'NAMA SUSUPAN', current_stock: 999 },
        { referer: `/products/${v.product_id}/variants/${v.id}/edit` },
    );
    expect(r.text).toContain('Varian produk berhasil diperbarui.');
    const after = variantBySku('TC056-A');
    expect(after.name).toBe('Nama Asli');
    expect(Number(after.current_stock)).toBe(4);
    expect(Number(val('select count(*) from product_rename_logs'))).toBe(logs);
});

async function deleteVariantUi(browser, productId, variantName) {
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/products/${productId}`);
    await page.locator(`[aria-label="Hapus varian ${variantName}"]`).click();
    await page.locator('form[method="POST"]:visible').getByRole('button', { name: 'Ya, Hapus' }).click();
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page };
}

test('TC-057 [VAR-009] Varian tanpa riwayat dapat dihapus', async ({ browser }) => {
    const { product } = await productWithVariants(admin, 'TC057 Produk', [{ sku: 'TC057-A', name: 'TC057 Varian' }]);
    const { ctx, page } = await deleteVariantUi(browser, product.id, 'TC057 Varian');
    await expectText(page, 'Varian "TC057 Varian" berhasil dihapus.');
    await ctx.close();
    expect(variantBySku('TC057-A')).toBeUndefined();
});

test('TC-058 [VAR-010] Varian bertransaksi ditolak dihapus', async ({ browser }) => {
    const { product, variants } = await productWithVariants(admin, 'TC058 Produk', [{ sku: 'TC058-A', name: 'TC058 Varian' }]);
    await stockIn(gudang, [{ variant_id: variants[0].id, qty: 2 }]);
    const { ctx, page } = await deleteVariantUi(browser, product.id, 'TC058 Varian');
    await expectText(page, 'tidak dapat dihapus karena sudah memiliki stok atau riwayat transaksi');
    await ctx.close();
    expect(variantBySku('TC058-A')).toBeTruthy();
});
