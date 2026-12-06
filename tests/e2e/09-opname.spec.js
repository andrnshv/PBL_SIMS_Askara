// SC-10 Stock Opname — TC-121 s.d. TC-131 (docs/05 §2.10)
import { test, expect } from '@playwright/test';
import { Actor, idFrom } from './lib/actor.js';
import { one, val, q, variantBySku, stockOf, movementsOf } from './lib/db.js';
import { USERS } from './lib/env.js';
import { pageAs, expectText, pickVariant } from './lib/ui.js';
import { productWithVariants, stockIn, opname } from './lib/data.js';

let admin, gudang;
test.beforeAll(async () => {
    admin = await Actor.login(USERS.admin);
    gudang = await Actor.login(USERS.gudang);
});
test.afterAll(async () => {
    for (const a of [admin, gudang]) await a?.dispose();
});

async function stocked(skus) {
    const tc = skus[0].split('-')[0];
    const { variants } = await productWithVariants(admin, `${tc} Produk`, skus.map((s) => ({ sku: s, name: s })));
    return variants;
}

/** Isi formulir opname di UI. rows: [{sku, counted, note}] */
async function fillOpname(page, rows) {
    for (const r of rows) {
        await pickVariant(page, r.sku);
        const tr = page.locator('tbody tr', { hasText: r.sku }).first();
        if (r.counted !== undefined && r.counted !== null) await tr.locator('input[name$="[counted]"]').fill(String(r.counted));
        if (r.note) await tr.locator('input[name$="[note]"], textarea[name$="[note]"]').first().fill(r.note);
    }
}

async function submitOpname(page, action) {
    const btn = page.locator(`button[name="action"][value="${action}"]`);
    if (!(await btn.isEnabled())) {
        test.info().annotations.push({ type: 'validasi antarmuka', description: `Tombol ${action} dinonaktifkan oleh antarmuka; formulir dikirim langsung agar validasi server teruji.` });
        await btn.evaluate((b) => b.removeAttribute('disabled'));
    }
    await Promise.all([page.waitForLoadState('domcontentloaded'), btn.click()]);
    await page.waitForLoadState('domcontentloaded');
    return idFrom(page.url(), /\/stock\/opname\/(\d+)/);
}

test('TC-121 [OPN-001] Draft opname tersimpan tanpa mengubah stok', async ({ browser }) => {
    const [v] = await stocked(['TC121-A']);
    await stockIn(gudang, [{ variant_id: v.id, qty: 10 }]);
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto('/stock/opname/create');
    await fillOpname(page, [{ sku: 'TC121-A', counted: 8, note: 'cek' }]);
    const id = await submitOpname(page, 'draft');
    await expectText(page, 'Draft opname disimpan.');
    await ctx.close();
    expect(val('select status from stock_opnames where id = ?', id)).toBe('draft');
    expect(stockOf('TC121-A')).toBe(10);
    expect(movementsOf(v.id).filter((m) => m.movement_type === 'opname_adjustment').length).toBe(0);
});

const draft121 = () => Number(val("select o.id from stock_opnames o join stock_opname_items i on i.opname_id = o.id join product_variants v on v.id = i.variant_id where v.sku = 'TC121-A' and o.status = 'draft'"));

test('TC-122 [OPN-002] Draft dapat dibuka dan diperbarui', async ({ browser }) => {
    const id = draft121();
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto(`/stock/opname/${id}/edit`);
    await page.locator('tbody tr', { hasText: 'TC121-A' }).locator('input[name$="[counted]"]').fill('9');
    await submitOpname(page, 'draft');
    await page.goto(`/stock/opname/${id}/edit`);
    const value = await page.locator('tbody tr', { hasText: 'TC121-A' }).locator('input[name$="[counted]"]').inputValue();
    await ctx.close();
    expect(Number(value)).toBe(9);
    expect(stockOf('TC121-A')).toBe(10);
});

test('TC-123 [OPN-003] Draft dapat dihapus', async ({ browser }) => {
    const id = draft121();
    const no = val('select opname_no from stock_opnames where id = ?', id);
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto(`/stock/opname/${id}/edit`);
    const del = page.locator(`form[action$="/stock/opname/${id}"]:has(input[name="_method"][value="DELETE"]) button[type="submit"]`).first();
    if (await del.count()) {
        await Promise.all([page.waitForLoadState('domcontentloaded'), del.click()]);
    } else {
        await page.goto('/stock/opname?status=draft');
        const row = page.locator('tr', { hasText: no });
        await Promise.all([page.waitForLoadState('domcontentloaded'), row.getByRole('button', { name: /Hapus/i }).click()]);
        const confirm = page.getByRole('button', { name: /Ya|Hapus/i }).last();
        if (await confirm.isVisible().catch(() => false)) await confirm.click();
    }
    await page.waitForLoadState('domcontentloaded');
    await expectText(page, `Draft ${no} dihapus.`);
    await ctx.close();
    expect(one('select id from stock_opnames where id = ?', id)).toBeUndefined();
});

test('TC-124 [OPN-004] Opname selesai menyesuaikan stok dan mencatat penyesuaian', async ({ browser }) => {
    const [A, B] = await stocked(['TC124-A', 'TC124-B']);
    await stockIn(gudang, [{ variant_id: A.id, qty: 10 }, { variant_id: B.id, qty: 5 }]);
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto('/stock/opname/create');
    await fillOpname(page, [
        { sku: 'TC124-A', counted: 8, note: 'Rusak 2' },
        { sku: 'TC124-B', counted: 6, note: 'Ketemu 1' },
    ]);
    const id = await submitOpname(page, 'finish');
    await expectText(page, 'Opname selesai dan penyesuaian stok berhasil dicatat.');
    await ctx.close();
    expect([stockOf('TC124-A'), stockOf('TC124-B')]).toEqual([8, 6]);
    const no = val('select opname_no from stock_opnames where id = ?', id);
    expect(no).toMatch(/^OPN-/);
    const adj = q("select variant_id, qty_change, reference_id from stock_movements where movement_type = 'opname_adjustment' and reference_id = ? order by variant_id", id);
    expect(adj.map((m) => m.qty_change)).toEqual([-2, 1]);
});

test('TC-125 [OPN-005] Varian tanpa selisih tidak menghasilkan pergerakan; petugas & waktu tercatat', async ({ browser }) => {
    const [v] = await stocked(['TC125-A']);
    await stockIn(gudang, [{ variant_id: v.id, qty: 4 }]);
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto('/stock/opname/create');
    await fillOpname(page, [{ sku: 'TC125-A', counted: 4 }]);
    const id = await submitOpname(page, 'finish');
    const body = await page.locator('body').innerText();
    await ctx.close();
    expect(movementsOf(v.id).filter((m) => m.movement_type === 'opname_adjustment').length).toBe(0);
    const o = one('select * from stock_opnames where id = ?', id);
    expect(o.status).toBe('completed');
    expect(o.completed_at).toBeTruthy();
    expect(body).toContain('Staff Gudang E2E');
});

test('TC-126 [OPN-006] Menyelesaikan opname dengan varian belum dihitung ditolak', async ({ browser }) => {
    const [A, B] = await stocked(['TC126-A', 'TC126-B']);
    await stockIn(gudang, [{ variant_id: A.id, qty: 3 }, { variant_id: B.id, qty: 3 }]);
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto('/stock/opname/create');
    await fillOpname(page, [{ sku: 'TC126-A', counted: 3 }, { sku: 'TC126-B' }]);
    await submitOpname(page, 'finish');
    await expectText(page, 'Semua varian harus memiliki hasil hitung fisik sebelum opname diselesaikan.');
    await ctx.close();
    expect([stockOf('TC126-A'), stockOf('TC126-B')]).toEqual([3, 3]);
});

test('TC-127 [OPN-007] Selisih tanpa catatan ditolak', async ({ browser }) => {
    const [v] = await stocked(['TC127-A']);
    await stockIn(gudang, [{ variant_id: v.id, qty: 5 }]);
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto('/stock/opname/create');
    await fillOpname(page, [{ sku: 'TC127-A', counted: 3 }]);
    await submitOpname(page, 'finish');
    await expectText(page, 'Catatan wajib diisi untuk varian yang memiliki selisih.');
    await ctx.close();
    expect(stockOf('TC127-A')).toBe(5);
});

test('TC-128 [OPN-008] Hasil hitung negatif ditolak', async () => {
    const [v] = await stocked(['TC128-A']);
    await stockIn(gudang, [{ variant_id: v.id, qty: 2 }]);
    const { res } = await opname(gudang, [{ variant_id: v.id, counted: -1, note: 'x' }], { action: 'finish' });
    expect(res.status).toBe(302);
    const page = await gudang.get(res.location);
    expect(page.text).toMatch(/items\.0\.counted|at least 0|minimal/i);
    expect(stockOf('TC128-A')).toBe(2);
    expect(val("select count(*) from stock_opname_items i join product_variants v on v.id = i.variant_id where v.sku = 'TC128-A'")).toBe(0);
});

const opname124 = () => Number(val("select o.id from stock_opnames o join stock_opname_items i on i.opname_id = o.id join product_variants v on v.id = i.variant_id where v.sku = 'TC124-A'"));

test('TC-129 [OPN-009] Opname selesai tidak dapat diubah atau dihapus', async ({ browser }) => {
    const id = opname124();
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto(`/stock/opname/${id}/edit`);
    await expect(page).toHaveURL(new RegExp(`/stock/opname/${id}$`));
    await ctx.close();
    const a = variantBySku('TC124-A');
    const r1 = await gudang.send('PUT', `/stock/opname/${id}`, { action: 'finish', opname_date: '2026-12-06', warehouse: 'Gudang Utama', items: [{ variant_id: a.id, counted: 1, note: 'x' }] }, { referer: `/stock/opname/${id}` });
    expect(r1.text).toContain('Opname yang sudah selesai tidak dapat diubah.');
    const r2 = await gudang.send('DELETE', `/stock/opname/${id}`, {}, { referer: `/stock/opname/${id}` });
    expect(r2.text).toContain('Hanya draft opname yang boleh dihapus.');
    expect(stockOf('TC124-A')).toBe(8);
    expect(val('select status from stock_opnames where id = ?', id)).toBe('completed');
});

test('TC-130 [OPN-010] Pembelian/Penjualan hanya melihat opname selesai', async ({ browser }) => {
    const [v] = await stocked(['TC130-A']);
    const { id } = await opname(gudang, [{ variant_id: v.id, counted: 0 }], { action: 'draft', notes: 'TC130 draft' });
    const draftNo = val('select opname_no from stock_opnames where id = ?', id);
    const doneNo = val('select opname_no from stock_opnames where id = ?', opname124());
    const problems = [];
    for (const role of ['pembelian', 'penjualan']) {
        const { ctx, page } = await pageAs(browser, role);
        for (const url of ['/stock/opname', '/stock/opname?status=draft']) {
            await page.goto(url);
            const body = await page.locator('body').innerText();
            if (body.includes(draftNo)) problems.push(`${role} ${url}: draft ${draftNo} tampil`);
            if (url === '/stock/opname' && !body.includes(doneNo)) problems.push(`${role} ${url}: opname selesai ${doneNo} tidak tampil`);
        }
        await ctx.close();
    }
    expect(problems, problems.join('\n')).toEqual([]);
});

test('TC-131 [OPN-011] Pembelian membuka URL draft dialihkan dengan pesan', async ({ browser }) => {
    const id = Number(val("select o.id from stock_opnames o where o.notes = 'TC130 draft'"));
    const { ctx, page } = await pageAs(browser, 'pembelian');
    await page.goto(`/stock/opname/${id}`);
    await expect(page).toHaveURL(/\/stock\/opname$/);
    await expectText(page, 'Draft opname tidak dapat diakses.');
    await ctx.close();
});
