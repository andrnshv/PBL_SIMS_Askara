// SC-19 Profil, SC-20 Bahasa, SC-21 Route template — TC-191 s.d. TC-196 (docs/05 §2.19)
import { test, expect } from '@playwright/test';
import { Actor } from './lib/actor.js';
import { one } from './lib/db.js';
import { USERS } from './lib/env.js';
import { guestPage, pageAs, uiLogin, expectText, fill } from './lib/ui.js';

test('TC-191 [PRF-001] Pengguna mengubah nama dan email sendiri', async ({ browser }) => {
    const { ctx, page } = await guestPage(browser);
    await uiLogin(page, USERS.profil);
    await page.goto('/profile');
    const form = page.locator('form:has(input[name="_method"][value="PUT"]):has([name="email"])').first();
    if (!(await form.isVisible())) {
        const edit = page.getByRole('button', { name: /Edit|Ubah/i }).first();
        if (await edit.count()) await edit.click();
    }
    await fill(form, { name: 'TC191 Profil', email: 'tc191@test.com' });
    await Promise.all([page.waitForLoadState('domcontentloaded'), form.locator('button[type="submit"], button:not([type="button"])').last().click()]);
    await page.waitForLoadState('domcontentloaded');
    await expectText(page, 'Profil berhasil diperbarui.');
    await expectText(page, 'TC191 Profil');
    await ctx.close();
    const g = await guestPage(browser);
    await uiLogin(g.page, 'tc191@test.com');
    await expect(g.page).toHaveURL(/127\.0\.0\.1:8010\/$/);
    await g.ctx.close();
});

test('TC-192 [PRF-002] Email milik pengguna lain ditolak', async ({ browser }) => {
    const { ctx, page } = await guestPage(browser);
    await uiLogin(page, 'tc191@test.com');
    await page.goto('/profile');
    const form = page.locator('form:has(input[name="_method"][value="PUT"]):has([name="email"])').first();
    if (!(await form.isVisible())) {
        const edit = page.getByRole('button', { name: /Edit|Ubah/i }).first();
        if (await edit.count()) await edit.click();
    }
    await fill(form, { email: USERS.admin });
    await Promise.all([page.waitForLoadState('domcontentloaded'), form.locator('button[type="submit"], button:not([type="button"])').last().click()]);
    await page.waitForLoadState('domcontentloaded');
    const body = await page.locator('body').innerText();
    await ctx.close();
    expect(one('select email from users where name = ?', 'TC191 Profil').email).toBe('tc191@test.com');
    expect(body).toMatch(/email/i);
    expect(body).toMatch(/taken|sudah|digunakan|terdaftar/i);
});

test('TC-193 [PRF-003] role dan is_active yang disisipkan di PUT /profile diabaikan', async () => {
    const a = await Actor.login('tc191@test.com');
    await a.send('PUT', '/profile', { name: 'TC191 Profil', email: 'tc191@test.com', role: 'admin', is_active: 0 }, { referer: '/profile' });
    const u = one('select role, is_active from users where email = ?', 'tc191@test.com');
    expect([u.role, Number(u.is_active)]).toEqual(['staff_penjualan', 1]);
    expect((await a.get('/signup')).status).toBe(403);
    await a.dispose();
});

test('TC-194 [LOC-001] Bahasa yang didukung diterapkan pada halaman berikutnya', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'penjualan');
    const result = {};
    for (const loc of ['en', 'de', 'ar']) {
        await page.goto(`/locale/${loc}`);
        await page.goto('/');
        result[loc] = { lang: await page.locator('html').getAttribute('lang'), dir: await page.locator('html').getAttribute('dir') };
    }
    await page.goto('/locale/en');
    await ctx.close();
    test.info().annotations.push({ type: 'hasil', description: JSON.stringify(result) });
    expect(result.en.lang).toBe('en');
    expect(result.de.lang).toBe('de');
    expect(result.ar.dir).toBe('rtl');
});

test('TC-195 [LOC-002] Kode bahasa tidak dikenal diabaikan', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'penjualan');
    await page.goto('/');
    const before = await page.locator('html').getAttribute('lang');
    const resp = await page.goto('/locale/xx');
    expect(resp.status()).toBeLessThan(500);
    await page.goto('/');
    expect(await page.locator('html').getAttribute('lang')).toBe(before);
    await ctx.close();
});

test('TC-196 [TPL-001] 13 route template bawaan tidak dapat diakses', async () => {
    const routes = ['/calendar', '/form-elements', '/basic-tables', '/blank', '/error-404', '/line-chart', '/bar-chart', '/alerts', '/avatars', '/badge', '/buttons', '/image', '/videos'];
    const open = [];
    for (const role of ['penjualan', 'admin']) {
        const a = await Actor.login(USERS[role]);
        for (const r of routes) if ((await a.get(r, { follow: false })).status === 200) open.push(`${role} ${r}`);
        await a.dispose();
    }
    test.info().annotations.push({ type: 'dapat diakses (200)', description: open.join(', ') || '-' });
    expect(open, `route template masih 200: ${open.join(', ')}`).toEqual([]);
});
