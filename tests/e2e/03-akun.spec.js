// SC-03 Manajemen Akun (gap kebutuhan FR-02) — TC-033 s.d. TC-037 (docs/05 §2.3)
// Fitur belum ada pada fce5a1d. Script mencari halaman kelola akun melalui menu "Akun" di sidebar
// (selain "Tambah Akun"); bila tidak ada, TC gagal dengan pesan "fitur tidak tersedia".
import { test, expect } from '@playwright/test';
import { one } from './lib/db.js';
import { USERS } from './lib/env.js';
import { pageAs, guestPage, uiLogin, expectText } from './lib/ui.js';

const LABEL_EDIT = /^(Ubah|Edit)$/i;
const LABEL_NONAKTIF = /Nonaktif/i;
const LABEL_AKTIF = /^Aktifkan/i;

async function openAccountList(page) {
    await page.goto('/');
    const links = await page
        .locator('aside a[href]')
        .evaluateAll((as) => as.map((a) => ({ href: a.href, text: a.textContent.replace(/\s+/g, ' ').trim() })));
    const cand = links.find((l) => l.href.startsWith('http://127.0.0.1:8010') && /akun|pengguna|user/i.test(l.text) && !/tambah|profile/i.test(l.text + l.href));
    expect(cand, 'Fitur tidak tersedia: tidak ada menu daftar/kelola akun selain "Tambah Akun" (GAP-01, FR-02).').toBeTruthy();
    await page.goto(cand.href);
    return cand.href;
}

function rowOf(page, email) {
    return page.locator('tr, li, [role="row"]', { hasText: email }).first();
}

test('TC-033 [AKUN-001] Admin melihat daftar akun beserta peran dan status', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'admin');
    await openAccountList(page);
    for (const email of [USERS.admin, USERS.gudang, USERS.penjualan, USERS.pembelian, USERS.nonaktif]) {
        await expectText(page, email);
    }
    await expect(rowOf(page, USERS.gudang)).toContainText(/Gudang/i);
    await expect(rowOf(page, USERS.nonaktif)).toContainText(/Nonaktif|Tidak aktif/i);
    await ctx.close();
});

test('TC-034 [AKUN-002] Admin mengubah nama, email, dan peran akun', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'admin');
    await openAccountList(page);
    await rowOf(page, USERS.akunUbah).getByRole('link', { name: LABEL_EDIT }).or(rowOf(page, USERS.akunUbah).getByRole('button', { name: LABEL_EDIT })).first().click();
    await page.locator('[name="name"]').fill('TC034 Akun Diubah');
    await page.locator('[name="email"]').fill('tc034@test.com');
    await page.locator('[name="role"]').selectOption('staff_gudang');
    await page.locator('form:has([name="role"]) button[type="submit"]').first().click();
    await page.waitForLoadState('domcontentloaded');
    await ctx.close();
    expect(one('select role, name from users where email = ?', 'tc034@test.com')).toEqual({ role: 'staff_gudang', name: 'TC034 Akun Diubah' });

    const g = await guestPage(browser);
    await uiLogin(g.page, 'tc034@test.com');
    await expect(g.page).toHaveURL(/127\.0\.0\.1:8010\/$/);
    expect((await g.page.goto('/sales')).status()).toBe(403);
    expect((await g.page.goto('/stock/opname/create')).status()).toBe(200);
    await g.ctx.close();
});

test('TC-035 [AKUN-003] Admin menonaktifkan akun sehingga tidak dapat login', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'admin');
    await openAccountList(page);
    const row = rowOf(page, 'tc034@test.com');
    await row.getByRole('button', { name: LABEL_NONAKTIF }).or(row.getByRole('link', { name: LABEL_NONAKTIF })).first().click();
    const confirm = page.getByRole('button', { name: /Ya|Nonaktifkan|Konfirmasi/i }).last();
    if (await confirm.isVisible().catch(() => false)) await confirm.click();
    await page.waitForLoadState('domcontentloaded');
    await ctx.close();
    expect(Number(one('select is_active from users where email = ?', 'tc034@test.com')?.is_active)).toBe(0);

    const g = await guestPage(browser);
    await uiLogin(g.page, 'tc034@test.com');
    await expect(g.page).toHaveURL(/\/signin$/);
    await expectText(g.page, 'Email atau password salah, atau akun tidak aktif.');
    await g.ctx.close();
});

test('TC-036 [AKUN-004] Admin mengaktifkan kembali akun', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'admin');
    await openAccountList(page);
    const row = rowOf(page, 'tc034@test.com');
    await row.getByRole('button', { name: LABEL_AKTIF }).or(row.getByRole('link', { name: LABEL_AKTIF })).first().click();
    await page.waitForLoadState('domcontentloaded');
    await ctx.close();
    const g = await guestPage(browser);
    await uiLogin(g.page, 'tc034@test.com');
    await expect(g.page).toHaveURL(/127\.0\.0\.1:8010\/$/);
    await g.ctx.close();
});

test('TC-037 [AKUN-005] Admin tidak dapat menonaktifkan akunnya sendiri', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'admin');
    await openAccountList(page);
    const row = rowOf(page, USERS.admin);
    const btn = row.getByRole('button', { name: LABEL_NONAKTIF }).or(row.getByRole('link', { name: LABEL_NONAKTIF })).first();
    if ((await btn.count()) > 0 && (await btn.isEnabled())) {
        await btn.click();
        const confirm = page.getByRole('button', { name: /Ya|Nonaktifkan|Konfirmasi/i }).last();
        if (await confirm.isVisible().catch(() => false)) await confirm.click();
        await page.waitForLoadState('domcontentloaded');
    }
    expect(Number(one('select is_active from users where email = ?', USERS.admin).is_active)).toBe(1);
    await ctx.close();
    const g = await guestPage(browser);
    await uiLogin(g.page, USERS.admin);
    await expect(g.page).toHaveURL(/127\.0\.0\.1:8010\/$/);
    await g.ctx.close();
});
