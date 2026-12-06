// SC-01 Autentikasi — TC-001 s.d. TC-019 (docs/05 §2.1)
import { test, expect } from '@playwright/test';
import { Actor } from './lib/actor.js';
import { one, val, dbSet } from './lib/db.js';
import { USERS } from './lib/env.js';
import { guestPage, pageAs, uiLogin, expectText, formWith, browserValidity } from './lib/ui.js';

const MSG_GAGAL = 'Email atau password salah, atau akun tidak aktif.';

test('TC-001 [AUTH-001] Admin login mendarat di dashboard', async ({ browser }) => {
    const { ctx, page } = await guestPage(browser);
    await uiLogin(page, USERS.admin);
    await expect(page).toHaveURL(/127\.0\.0\.1:8010\/$/);
    await expectText(page, 'Admin E2E');
    await expectText(page, 'Berhasil login.');
    expect(val('select last_login_at from users where email = ?', USERS.admin)).toBeTruthy();
    await ctx.close();
});

test('TC-002 [AUTH-002] Gudang, Penjualan, Pembelian login mendarat di dashboard', async ({ browser }) => {
    for (const [email, name] of [
        [USERS.gudang, 'Staff Gudang E2E'],
        [USERS.penjualan, 'Staff Penjualan E2E'],
        [USERS.pembelian, 'Staff Pembelian E2E'],
    ]) {
        const { ctx, page } = await guestPage(browser);
        await uiLogin(page, email);
        await expect(page, email).toHaveURL(/127\.0\.0\.1:8010\/$/);
        await expectText(page, name);
        await ctx.close();
    }
});

test('TC-003 [AUTH-003] Kata sandi salah ditolak dengan pesan umum', async ({ browser }) => {
    const { ctx, page } = await guestPage(browser);
    await uiLogin(page, USERS.admin, 'salah12345');
    await expect(page).toHaveURL(/\/signin$/);
    await expectText(page, MSG_GAGAL);
    await expect(page.locator('input[name="email"]')).toHaveValue(USERS.admin);
    await page.goto('/');
    await expect(page).toHaveURL(/\/signin$/);
    await ctx.close();
});

test('TC-004 [AUTH-004] Email tidak terdaftar ditolak dengan pesan yang sama', async ({ browser }) => {
    const { ctx, page } = await guestPage(browser);
    await uiLogin(page, 'tidakada@test.com');
    await expect(page).toHaveURL(/\/signin$/);
    await expectText(page, MSG_GAGAL);
    await ctx.close();
});

test('TC-005 [AUTH-005] Email & kata sandi kosong ditolak server', async () => {
    const g = await Actor.guest();
    const r = await g.send('POST', '/signin', { email: '', password: '' }, { referer: '/signin' });
    expect(r.url).toMatch(/\/signin$/);
    expect(r.text).toMatch(/email/i);
    expect(r.text).toMatch(/required|wajib/i);
    const home = await g.get('/', { follow: false });
    expect(home.status).toBe(302);
    test.info().annotations.push({ type: 'catatan', description: 'Halaman masuk hanya menampilkan $errors->first() (signin.blade.php:28).' });
    await g.dispose();
});

test('TC-006 [AUTH-006] Format email tidak valid ditolak', async () => {
    const g = await Actor.guest();
    const r = await g.send('POST', '/signin', { email: 'bukan-email', password: 'password123' }, { referer: '/signin' });
    expect(r.url).toMatch(/\/signin$/);
    expect(r.text).toMatch(/email/i);
    expect((await g.get('/', { follow: false })).status).toBe(302);
    await g.dispose();
});

test('TC-007 [AUTH-007] Percobaan ke-6 dikunci walau kata sandi benar', async ({ browser }) => {
    const { ctx, page } = await guestPage(browser);
    for (let i = 1; i <= 5; i++) {
        await uiLogin(page, USERS.ratelimit, `salah-${i}`);
        await expectText(page, MSG_GAGAL);
    }
    await uiLogin(page, USERS.ratelimit);
    await expect(page).toHaveURL(/\/signin$/);
    await expect(page.locator('body')).toContainText(/Terlalu banyak percobaan login\. Coba lagi dalam \d+ detik\./);
    await page.goto('/');
    await expect(page).toHaveURL(/\/signin$/);
    await ctx.close();
});

test('TC-008 [AUTH-008] Akun nonaktif tidak dapat login', async ({ browser }) => {
    const { ctx, page } = await guestPage(browser);
    await uiLogin(page, USERS.nonaktif);
    await expect(page).toHaveURL(/\/signin$/);
    await expectText(page, MSG_GAGAL);
    await ctx.close();
});

test('TC-009 [AUTH-009] Sesi akun yang dinonaktifkan diakhiri pada permintaan berikutnya', async ({ browser }) => {
    const { ctx, page } = await guestPage(browser);
    try {
        await uiLogin(page, USERS.korban);
        await page.goto('/stock');
        await expect(page).toHaveURL(/\/stock$/);
        dbSet('update users set is_active = 0 where email = ?', USERS.korban); // [DB-SET] DU-04
        await page.goto('/stock');
        await expect(page).toHaveURL(/\/signin$/);
        await expectText(page, 'Akun kamu tidak aktif. Hubungi admin.');
        await page.goto('/');
        await expect(page).toHaveURL(/\/signin$/);
    } finally {
        dbSet('update users set is_active = 1 where email = ?', USERS.korban);
        await ctx.close();
    }
});

test('TC-010 [AUTH-010] Logout mengakhiri sesi', async ({ browser }) => {
    const { ctx, page } = await guestPage(browser);
    await uiLogin(page, USERS.penjualan);
    await page.locator('form[action$="/logout"]').first().evaluate((f) => f.requestSubmit());
    await page.waitForURL(/\/signin$/);
    await page.goto('/');
    await expect(page).toHaveURL(/\/signin$/);
    await ctx.close();
});

test('TC-011 [AUTH-011] GET /logout tidak tersedia', async () => {
    const a = await Actor.login(USERS.penjualan);
    const r = await a.get('/logout', { follow: false });
    expect(r.status).toBe(405);
    expect((await a.get('/', { follow: false })).status).toBe(200);
    await a.dispose();
});

test('TC-012 [AUTH-012] Tamu membuka /stock diarahkan ke halaman masuk', async ({ browser }) => {
    const { ctx, page } = await guestPage(browser);
    await page.goto('/stock');
    await expect(page).toHaveURL(/\/signin$/);
    await ctx.close();
});

test('TC-013 [AUTH-013] Pengguna login membuka /signin diarahkan ke dashboard', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto('/signin');
    await expect(page).toHaveURL(/127\.0\.0\.1:8010\/$/);
    await ctx.close();
});

test('TC-014 [AUTH-014] Akun buatan Admin dapat login dengan hak sesuai peran', async ({ browser }) => {
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto('/signup');
    await page.locator('input[name="name"]').fill('TC014 Gudang Baru');
    await page.locator('input[name="email"]').fill('tc014@test.com');
    await page.locator('select[name="role"]').selectOption('staff_gudang');
    await page.locator('input[name="password"]').fill('rahasia123');
    await page.locator('input[name="password_confirmation"]').fill('rahasia123');
    await page.locator('form[action$="/signup"] button[type="submit"]').click();
    await expectText(page, 'Akun "TC014 Gudang Baru" berhasil dibuat.');
    await ctx.close();

    const g = await guestPage(browser);
    await uiLogin(g.page, 'tc014@test.com', 'rahasia123');
    await expect(g.page).toHaveURL(/127\.0\.0\.1:8010\/$/);
    const sidebar = g.page.locator('aside').first();
    await expect(sidebar).toContainText('Opname Stok');
    await expect(sidebar).toContainText('Migrasi Accurate');
    await expect(sidebar).not.toContainText('Transaksi Penjualan');
    const resp = await g.page.goto('/sales');
    expect(resp.status()).toBe(403);
    await g.ctx.close();
});

async function signupUi(browser, fields) {
    const { ctx, page } = await pageAs(browser, 'admin');
    await page.goto('/signup');
    for (const [k, v] of Object.entries(fields)) {
        const el = page.locator(`[name="${k}"]`);
        if (k === 'role') await el.selectOption(v);
        else await el.fill(v);
    }
    const invalid = await browserValidity(formWith(page, 'password_confirmation'));
    await page.locator('form[action$="/signup"] button[type="submit"]').click();
    await page.waitForLoadState('domcontentloaded');
    return { ctx, page, invalid };
}

test('TC-015 [AUTH-015] Email yang sudah terdaftar ditolak', async ({ browser }) => {
    const before = Number(val('select count(*) from users'));
    const { ctx, page } = await signupUi(browser, { name: 'TC015', email: USERS.admin, role: 'staff_gudang', password: 'rahasia123', password_confirmation: 'rahasia123' });
    await expectText(page, 'Email ini sudah terdaftar.');
    expect(Number(val('select count(*) from users'))).toBe(before);
    await ctx.close();
});

test('TC-016 [AUTH-016] Kata sandi 7 karakter ditolak, 8 karakter diterima', async ({ browser }) => {
    const a = await signupUi(browser, { name: 'TC016', email: 'tc016@test.com', role: 'staff_gudang', password: '1234567', password_confirmation: '1234567' });
    test.info().annotations.push({ type: 'validasi peramban', description: a.invalid.join(' | ') || 'tidak ada' });
    await expectText(a.page, 'Password minimal 8 karakter.');
    expect(one('select id from users where email = ?', 'tc016@test.com')).toBeUndefined();
    await a.ctx.close();
    const b = await signupUi(browser, { name: 'TC016', email: 'tc016@test.com', role: 'staff_gudang', password: '12345678', password_confirmation: '12345678' });
    await expectText(b.page, 'Akun "TC016" berhasil dibuat.');
    await b.ctx.close();
});

test('TC-017 [AUTH-017] Konfirmasi kata sandi berbeda ditolak', async ({ browser }) => {
    const { ctx, page } = await signupUi(browser, { name: 'TC017', email: 'tc017@test.com', role: 'staff_gudang', password: 'rahasia123', password_confirmation: 'rahasia124' });
    await expectText(page, 'Konfirmasi password tidak cocok.');
    expect(one('select id from users where email = ?', 'tc017@test.com')).toBeUndefined();
    await ctx.close();
});

test('TC-018 [AUTH-018] Peran di luar daftar ditolak', async () => {
    const a = await Actor.login(USERS.admin);
    const r = await a.send('POST', '/signup', { name: 'TC018', email: 'tc018@test.com', role: 'superadmin', password: 'rahasia123', password_confirmation: 'rahasia123' }, { referer: '/signup' });
    expect(r.text).toContain('Role tidak valid.');
    expect(one('select id from users where email = ?', 'tc018@test.com')).toBeUndefined();
    await a.dispose();
});

test('TC-019 [AUTH-019] Selain Admin tidak dapat membuka/mengirim tambah akun', async () => {
    for (const role of ['gudang', 'penjualan', 'pembelian']) {
        const a = await Actor.login(USERS[role]);
        expect((await a.get('/signup')).status, `GET ${role}`).toBe(403);
        const r = await a.send('POST', '/signup', { name: 'TC019', email: `tc019-${role}@test.com`, role: 'admin', password: 'rahasia123', password_confirmation: 'rahasia123' }, { referer: '/' });
        expect(r.status, `POST ${role}`).toBe(403);
        expect(one('select id from users where email = ?', `tc019-${role}@test.com`)).toBeUndefined();
        await a.dispose();
    }
});
