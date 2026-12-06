// SC-11 Daftar & Riwayat Stok, SC-12 Reorder Point — TC-132 s.d. TC-145 (docs/05 §2.11–2.12)
import { test, expect } from '@playwright/test';
import { Actor } from './lib/actor.js';
import { one, val, q, variantBySku } from './lib/db.js';
import { USERS } from './lib/env.js';
import { pageAs, expectText } from './lib/ui.js';
import { productWithVariants, stockIn, opname, voidReceipt } from './lib/data.js';

let admin, gudang, pembelian;
test.beforeAll(async () => {
    admin = await Actor.login(USERS.admin);
    gudang = await Actor.login(USERS.gudang);
    pembelian = await Actor.login(USERS.pembelian);
});
test.afterAll(async () => {
    for (const a of [admin, gudang, pembelian]) await a?.dispose();
});

const ACTIVE = "from product_variants v join products p on p.id = v.product_id where v.status = 'active' and p.status = 'active' and v.merged_into_variant_id is null";
const fmt = (n) => Number(n).toLocaleString('id-ID');

test('TC-132 [STK-001] Ringkasan tersedia/menipis/habis dan filter status', async ({ browser }) => {
    const { variants } = await productWithVariants(admin, 'TC132 Produk', [
        { sku: 'TC132-A', name: 'TC132 A', reorder: 5 },
        { sku: 'TC132-B', name: 'TC132 B', reorder: 5 },
        { sku: 'TC132-C', name: 'TC132 C', reorder: 5 },
    ]);
    await stockIn(gudang, [{ variant_id: variants[0].id, qty: 10 }, { variant_id: variants[1].id, qty: 3 }]);
    const tersedia = Number(val(`select count(*) ${ACTIVE} and v.current_stock > coalesce(v.reorder_point,0)`));
    const menipis = Number(val(`select count(*) ${ACTIVE} and v.current_stock > 0 and v.current_stock <= coalesce(v.reorder_point,0)`));
    const habis = Number(val(`select count(*) ${ACTIVE} and v.current_stock <= 0`));
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto('/stock');
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const problems = [];
    for (const [label, n] of [['tersedia', tersedia], ['menipis', menipis], ['habis', habis]]) {
        if (!new RegExp(`\\b${n}\\b`).test(body)) problems.push(`kartu ${label} tidak memuat ${n}`);
    }
    for (const [status, sku, others] of [['tersedia', 'TC132-A', ['TC132-B', 'TC132-C']], ['menipis', 'TC132-B', ['TC132-A', 'TC132-C']], ['habis', 'TC132-C', ['TC132-A', 'TC132-B']]]) {
        await page.goto(`/stock?q=TC132&status=${status}`);
        const t = await page.locator('tbody').innerText();
        if (!t.includes(sku)) problems.push(`filter ${status}: ${sku} tidak tampil`);
        for (const o of others) if (t.includes(o)) problems.push(`filter ${status}: ${o} ikut tampil`);
    }
    await ctx.close();
    test.info().annotations.push({ type: 'DB', description: `tersedia=${tersedia}, menipis=${menipis}, habis=${habis}` });
    expect(problems, problems.join('\n')).toEqual([]);
});

test('TC-133 [STK-002] Nilai persediaan total dan per baris', async ({ browser }) => {
    expect(variantBySku('TC090-A'), 'prasyarat TC-090').toBeTruthy();
    const total = Number(val(`select coalesce(sum(v.current_stock * v.cost_price),0) ${ACTIVE} and v.current_stock > 0`));
    const v = variantBySku('TC090-A');
    const rowValue = Number(v.current_stock) * Number(v.cost_price);
    const { ctx, page } = await pageAs(browser, 'gudang');
    await page.goto('/stock');
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    await page.goto('/stock?q=TC090-A');
    const row = await page.locator('tbody tr', { hasText: 'TC090-A' }).first().innerText();
    await ctx.close();
    expect(body, `nilai total ${fmt(total)}`).toContain(fmt(Math.round(total)));
    expect(row, `nilai baris ${fmt(rowValue)}`).toContain(fmt(rowValue));
});

test('TC-134 [STK-003] Pencarian/filter; varian nonaktif dan sumber merge tidak tampil', async ({ browser }) => {
    expect(variantBySku('TC110-A')?.status, 'prasyarat TC-110').toBe('inactive');
    expect(variantBySku('TC158-A')?.status, 'prasyarat TC-158').toBe('merged');
    const { ctx, page } = await pageAs(browser, 'gudang');
    const problems = [];
    await page.goto('/stock?q=TC132-A');
    if (!(await page.locator('tbody').innerText()).includes('TC132-A')) problems.push('cari SKU gagal');
    await page.goto('/stock?category=E2E&per_page=50&q=TC132');
    if (!(await page.locator('tbody').innerText()).includes('TC132-A')) problems.push('filter kategori gagal');
    for (const sku of ['TC110-A', 'TC158-A']) {
        await page.goto(`/stock?q=${sku}`);
        if ((await page.locator('tbody').innerText()).includes(sku)) problems.push(`${sku} masih tampil`);
    }
    await ctx.close();
    expect(problems, problems.join('\n')).toEqual([]);
});

test.describe('Riwayat stok', () => {
    let v135;
    test.beforeAll(async () => {
        const { variants } = await productWithVariants(admin, 'TC135 Produk', [{ sku: 'TC135-A', name: 'TC135 A' }]);
        v135 = variants[0];
        await stockIn(gudang, [{ variant_id: v135.id, qty: 10 }]);
        const r2 = await stockIn(gudang, [{ variant_id: v135.id, qty: 4 }]);
        await voidReceipt(gudang, r2, 'Uji riwayat');
        await opname(gudang, [{ variant_id: v135.id, counted: 9, note: 'Selisih 1' }], { action: 'finish' });
    });

    test('TC-135 [STK-004] Seluruh jenis pergerakan tampil dengan stok sebelum/sesudah dan petugas', async ({ browser }) => {
        const target = variantBySku('TC120-B');
        expect(target, 'prasyarat TC-120').toBeTruthy();
        const problems = [];
        const { ctx, page } = await pageAs(browser, 'admin');
        for (const [v, types] of [[target, ['sale_cancel', 'merge_adjustment']], [v135, ['receipt', 'receipt_void', 'opname_adjustment']]]) {
            const moves = q('select * from stock_movements where variant_id = ? order by id', v.id);
            for (const t of types) if (!moves.some((m) => m.movement_type === t)) problems.push(`DB: ${v.sku} tidak punya ${t}`);
            for (let i = 1; i < moves.length; i++) if (moves[i].stock_before !== moves[i - 1].stock_after) problems.push(`${v.sku}: rantai stok putus di movement ${moves[i].id}`);
            await page.goto(`/stock/history?variant=${v.id}&per_page=50`);
            const rows = await page.locator('tbody tr').allInnerTexts();
            if (rows.length !== moves.length) problems.push(`${v.sku}: ${rows.length} baris tampil, DB ${moves.length}`);
            for (const m of moves) {
                const hit = rows.some((r) => r.includes(String(m.stock_before)) && r.includes(String(m.stock_after)));
                if (!hit) problems.push(`${v.sku}: movement ${m.movement_type} ${m.stock_before}→${m.stock_after} tidak tampil`);
            }
            if (!rows.every((r) => /E2E/.test(r))) problems.push(`${v.sku}: ada baris tanpa nama petugas`);
        }
        await ctx.close();
        expect(problems, problems.join('\n')).toEqual([]);
    });

    test('TC-136 [STK-005] Filter Masuk/Keluar/Penyesuaian tidak tumpang tindih', async ({ browser }) => {
        const { ctx, page } = await pageAs(browser, 'admin');
        const count = async (type) => {
            await page.goto(`/stock/history?variant=${v135.id}&per_page=50${type ? `&type=${type}` : ''}`);
            const rows = await page.locator('tbody tr').allInnerTexts();
            return rows.filter((r) => /TC135/.test(r)).length;
        };
        const [all, masuk, keluar, adj] = [await count(''), await count('masuk'), await count('keluar'), await count('penyesuaian')];
        await ctx.close();
        test.info().annotations.push({ type: 'hitungan', description: `semua=${all}, masuk=${masuk}, keluar=${keluar}, penyesuaian=${adj}` });
        expect(masuk + keluar + adj).toBe(all);
        expect([masuk, keluar, adj]).toEqual([2, 1, 1]);
    });
});

test('TC-137 [STK-006] Pencarian nomor dokumen INV-, IN-, OPN-', async ({ browser }) => {
    const inv = val("select s.invoice_no from sales s join sale_items i on i.sale_id = s.id join product_variants v on v.id = i.variant_id where v.sku = 'TC105-A' order by s.id limit 1");
    const rin = val("select r.receipt_no from stock_receipts r join stock_receipt_items i on i.receipt_id = r.id join product_variants v on v.id = i.variant_id where v.sku = 'TC087-A'");
    const opn = val("select o.opname_no from stock_opnames o join stock_opname_items i on i.opname_id = o.id join product_variants v on v.id = i.variant_id where v.sku = 'TC124-A'");
    expect(inv && rin && opn, 'prasyarat TC-105, TC-087, TC-124').toBeTruthy();
    const { ctx, page } = await pageAs(browser, 'admin');
    const problems = [];
    for (const [no, sku] of [[inv, 'TC105-A'], [rin, 'TC087-A'], [opn, 'TC124-A']]) {
        await page.goto(`/stock/history?q=${encodeURIComponent(no)}`);
        const t = await page.locator('tbody').innerText();
        if (!t.includes(sku)) problems.push(`cari ${no}: pergerakan ${sku} tidak tampil`);
    }
    await ctx.close();
    expect(problems, problems.join('\n')).toEqual([]);
});

test('TC-138 [STK-007] Referensi pembatalan tampil sebagai "Batal …"', async ({ browser }) => {
    const inv = val("select s.invoice_no from sales s join sale_items i on i.sale_id = s.id join product_variants v on v.id = i.variant_id where v.sku = 'TC104-A' order by s.id limit 1");
    const rin = val("select r.receipt_no from stock_receipts r join stock_receipt_items i on i.receipt_id = r.id join product_variants v on v.id = i.variant_id where v.sku = 'TC097-A'");
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto(`/stock/history?q=${encodeURIComponent(inv)}`);
    const t1 = await page.locator('tbody').innerText();
    await page.goto(`/stock/history?q=${encodeURIComponent(rin)}`);
    const t2 = await page.locator('tbody').innerText();
    await ctx.close();
    expect(t1).toContain(`Batal ${inv}`);
    expect(t2).toContain(`Batal ${rin}`);
});

// ---------------- SC-12 Reorder ----------------

test('TC-139 [ROP-001] Status habis/menipis/aman', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'pembelian');
    await page.goto('/reorder?q=TC132');
    const row = async (sku) => (await page.locator('tbody tr', { hasText: sku }).first().innerText()).replace(/\s+/g, ' ');
    const [a, b, c] = [await row('TC132-A'), await row('TC132-B'), await row('TC132-C')];
    await ctx.close();
    expect(a).toMatch(/Tersedia/i); // kategori "aman" (ok) berlabel "Tersedia" di reorder/index.blade.php:11
    expect(b).toMatch(/Menipis/i);
    expect(c).toMatch(/Habis/i);
});

test('TC-140 [ROP-002] Urutan perhatian dan jumlah peringatan', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'pembelian');
    await page.goto('/reorder?per_page=50');
    const rows = await page.locator('tbody tr').allInnerTexts();
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    await ctx.close();
    const rank = (r) => (/Habis/i.test(r) ? 0 : /Menipis/i.test(r) ? 1 : 2);
    const ranks = rows.map(rank);
    const sorted = [...ranks].sort((x, y) => x - y);
    const alert = Number(val(`select count(*) ${ACTIVE} and v.current_stock <= v.reorder_point`));
    expect(ranks, 'urutan habis → menipis → aman').toEqual(sorted);
    expect(body).toMatch(new RegExp(`\\b${alert}\\b`));
});

async function reorderUi(browser, role, sku, value) {
    const { ctx, page } = await pageAs(browser, role);
    await page.goto(`/reorder?q=${sku}`);
    await page.locator('tbody tr', { hasText: sku }).locator('input[x-model^="rows["]').first().fill(String(value));
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.getByRole('button', { name: 'Simpan perubahan' }).click()]);
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page };
}

test('TC-141 [ROP-003] Staff Pembelian mengubah reorder point', async ({ browser }) => {
    await productWithVariants(admin, 'TC141 Produk', [{ sku: 'TC141-A', name: 'TC141 A', reorder: 5 }]);
    const { ctx, page } = await reorderUi(browser, 'pembelian', 'TC141-A', 12);
    await expectText(page, '1 reorder point berhasil disimpan.');
    await ctx.close();
    expect(Number(variantBySku('TC141-A').reorder_point)).toBe(12);
});

const reorderApi = (id, value, sku = 'TC141-A') =>
    pembelian.send('PUT', '/reorder', { items: { [id]: { reorder_point: value } } }, { referer: `/reorder?q=${sku}` });

test('TC-142 [ROP-004] Reorder point negatif atau pecahan ditolak', async () => {
    const v = variantBySku('TC141-A');
    const r1 = await reorderApi(v.id, -1);
    const r2 = await reorderApi(v.id, 2.5);
    expect(Number(variantBySku('TC141-A').reorder_point)).toBe(12);
    expect(r1.text).toContain('Perubahan belum tersimpan.');
    expect(r2.text).toContain('Perubahan belum tersimpan.');
    expect.soft(r1.text, 'pesan server untuk -1 tampil').toContain('Reorder point tidak boleh kurang dari 0.');
    expect.soft(r2.text, 'pesan server untuk 2.5 tampil').toContain('Reorder point harus bilangan bulat.');
});

test('TC-143 [ROP-005] Batas 1.000.000 diterima, 1.000.001 ditolak', async () => {
    const v = variantBySku('TC141-A');
    await reorderApi(v.id, 1000000);
    expect(Number(variantBySku('TC141-A').reorder_point)).toBe(1000000);
    const r = await reorderApi(v.id, 1000001);
    expect(Number(variantBySku('TC141-A').reorder_point)).toBe(1000000);
    expect(r.text).toContain('Perubahan belum tersimpan.');
    expect.soft(r.text, 'pesan server untuk 1.000.001 tampil').toContain('Reorder point terlalu besar.');
});

test('TC-144 [ROP-006] Reorder point varian nonaktif ditolak', async () => {
    const v = variantBySku('TC110-A');
    expect(v?.status, 'prasyarat TC-110').toBe('inactive');
    const before = Number(v.reorder_point);
    const r = await reorderApi(v.id, 77);
    expect(r.text).toContain('Ada varian yang tidak ditemukan atau sudah tidak aktif. Muat ulang halaman lalu coba lagi.');
    expect(Number(variantBySku('TC110-A').reorder_point)).toBe(before);
});

test('TC-145 [ROP-007] Admin dapat mengatur reorder point', async ({ browser }) => {
    await productWithVariants(admin, 'TC145 Produk', [{ sku: 'TC145-A', name: 'TC145 A', reorder: 5 }]);
    const { ctx, page } = await reorderUi(browser, 'admin', 'TC145-A', 8);
    await expectText(page, '1 reorder point berhasil disimpan.');
    await ctx.close();
    expect(Number(variantBySku('TC145-A').reorder_point)).toBe(8);
});
