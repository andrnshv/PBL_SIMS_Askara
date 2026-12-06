// Helper lapis [UI] (Chromium).
import path from 'node:path';
import { expect } from '@playwright/test';
import { AUTH_DIR, PASSWORD } from './env.js';

/** Buka konteks peramban dengan sesi tersimpan untuk peran tertentu. */
export async function pageAs(browser, role) {
    const ctx = await browser.newContext({ storageState: path.join(AUTH_DIR, `${role}.json`) });
    const page = await ctx.newPage();
    page.on('dialog', (d) => d.accept()); // pengguna menekan "OK" pada confirm()
    return { ctx, page };
}

/** Konteks peramban tanpa sesi. */
export async function guestPage(browser) {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    page.on('dialog', (d) => d.accept());
    return { ctx, page };
}

export async function uiLogin(page, email, password = PASSWORD) {
    await page.goto('/signin');
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="password"]').fill(password);
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.locator('form[action$="/signin"] button[type="submit"]').click()]);
    await page.waitForLoadState('domcontentloaded');
}

export async function expectText(page, text) {
    await expect(page.locator('body')).toContainText(text);
}

export async function expectNoText(page, text) {
    await expect(page.locator('body')).not.toContainText(text);
}

/** Formulir pertama yang memuat field bernama tertentu. */
export function formWith(page, field) {
    return page.locator(`form:has([name="${field}"])`).first();
}

/**
 * Matikan validasi bawaan peramban (required/minlength) pada formulir agar validasi SERVER
 * ikut teruji. Status validitas peramban dikembalikan untuk dicatat sebagai anotasi.
 */
export async function browserValidity(form) {
    return form.evaluate((f) => {
        const invalid = [...f.elements].filter((el) => el.willValidate && !el.checkValidity()).map((el) => `${el.name}: ${el.validationMessage}`);
        f.noValidate = true;
        return invalid;
    });
}

/** Isi nilai input readonly/datepicker secara langsung. */
export async function setValue(page, selector, value) {
    await page.locator(selector).evaluate((el, v) => {
        el.removeAttribute('readonly');
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
}

/** Isi field berdasarkan atribut name (input, textarea, atau select) di dalam scope. */
export async function fill(scope, values) {
    for (const [name, value] of Object.entries(values)) {
        const el = scope.locator(`[name="${name}"]`).first();
        const tag = await el.evaluate((e) => e.tagName.toLowerCase());
        if (tag === 'select') await el.selectOption(String(value));
        else await el.fill(String(value));
    }
}

/** Klik tombol submit pertama di formulir yang memuat field tertentu, lalu tunggu halaman termuat. */
export async function submitFormWith(page, field, buttonName) {
    const form = formWith(page, field);
    const btn = buttonName ? form.getByRole('button', { name: buttonName }) : form.locator('button[type="submit"]').first();
    await Promise.all([page.waitForEvent('load').catch(() => {}), btn.click()]);
    await page.waitForLoadState('domcontentloaded');
}

/** Klik dan tunggu navigasi selesai. */
export async function clickNav(page, locator) {
    await Promise.all([page.waitForLoadState('domcontentloaded'), locator.click()]);
    await page.waitForLoadState('networkidle').catch(() => {});
}

/** Pilih varian lewat modal "Tambah varian" (stok masuk & opname). */
export async function pickVariant(page, sku) {
    await page.getByRole('button', { name: /Tambah varian/i }).first().click();
    const search = page.getByPlaceholder('Cari nama produk, varian, atau SKU...').last();
    await search.fill(sku);
    await page.locator('li button', { hasText: sku }).first().click();
}
