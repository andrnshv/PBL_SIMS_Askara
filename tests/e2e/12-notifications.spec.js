// SC-13 Notifikasi Stok — TC-146 s.d. TC-150 (docs/05 §2.13). Email dibaca dari laravel.log (MAIL_MAILER=log).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { Actor } from './lib/actor.js';
import { val } from './lib/db.js';
import { USERS, ROOT } from './lib/env.js';
import { logMark, mailsSince } from './lib/evidence.js';
import { productWithVariants, stockIn, sell } from './lib/data.js';

let admin, gudang, penjualan;
test.beforeAll(async () => {
    const env = fs.readFileSync(path.join(ROOT, '.env.e2e'), 'utf8');
    const m = env.match(/^STOCK_ALERT_TO=(.*)$/m);
    if (m && m[1].trim() !== '') throw new Error('PK-01 tidak terpenuhi: STOCK_ALERT_TO terisi di .env.e2e');
    admin = await Actor.login(USERS.admin);
    gudang = await Actor.login(USERS.gudang);
    penjualan = await Actor.login(USERS.penjualan);
});
test.afterAll(async () => {
    for (const a of [admin, gudang, penjualan]) await a?.dispose();
});

const store = {};

test('TC-146 [NTF-001] Penjualan yang menghabiskan stok menghasilkan email Stok Habis', async () => {
    const { variants } = await productWithVariants(admin, 'TC146 Produk', [{ sku: 'TC146-A', name: 'TC146 A', reorder: 0 }]);
    await stockIn(gudang, [{ variant_id: variants[0].id, qty: 2 }]);
    const mark = logMark();
    await sell(penjualan, [{ variant_id: variants[0].id, quantity: 2 }]);
    const mails = mailsSince(mark).filter((m) => m.subject.startsWith('[Stok Habis]'));
    store.empty = mails[0];
    expect(mails.length, 'jumlah email Stok Habis').toBe(1);
    expect(mails[0].subject).toBe('[Stok Habis] 1 varian');
    expect(mails[0].raw).toContain('TC146 A');
});

test('TC-147 [NTF-002] Penerima hanya Admin/Pembelian/Gudang yang aktif', async () => {
    expect(store.empty, 'prasyarat TC-146').toBeTruthy();
    const to = store.empty.to;
    test.info().annotations.push({ type: 'penerima', description: to.join(', ') });
    for (const e of [USERS.admin, USERS.gudang, USERS.pembelian]) expect(to, e).toContain(e);
    for (const e of [USERS.nonaktif, USERS.penjualan]) expect(to, e).not.toContain(e);
    const expected = Number(val("select count(*) from users where role in ('admin','staff_pembelian','staff_gudang') and is_active = 1"));
    expect(to.length).toBe(expected);
});

test('TC-148 [NTF-003] Stok melewati reorder point menghasilkan email Perlu Reorder', async () => {
    const { variants } = await productWithVariants(admin, 'TC148 Produk', [{ sku: 'TC148-A', name: 'TC148 A', reorder: 5 }]);
    await stockIn(gudang, [{ variant_id: variants[0].id, qty: 6 }]);
    const mark = logMark();
    await sell(penjualan, [{ variant_id: variants[0].id, quantity: 1 }]);
    const mails = mailsSince(mark).filter((m) => m.subject.startsWith('[Perlu Reorder]'));
    expect(mails.length).toBe(1);
    expect(mails[0].raw).toContain('Batas reorder: 5');
    const to = mails[0].to;
    test.info().annotations.push({ type: 'penerima', description: to.join(', ') });
    expect(to).toContain(USERS.admin);
    expect(to).toContain(USERS.pembelian);
    expect(to).not.toContain(USERS.gudang);
    expect(to).not.toContain(USERS.penjualan);
});

test('TC-149 [NTF-004] Stok yang sudah di bawah batas tidak memicu email ulang', async () => {
    const id = Number(val("select id from product_variants where sku = 'TC148-A'"));
    const mark = logMark();
    await sell(penjualan, [{ variant_id: id, quantity: 1 }]);
    const mails = mailsSince(mark).filter((m) => m.subject.startsWith('[Perlu Reorder]') && m.raw.includes('TC148 A'));
    expect(mails.length).toBe(0);
});

test('TC-150 [NTF-005] Penerimaan barang menghasilkan email Stok Masuk', async () => {
    const { variants } = await productWithVariants(admin, 'TC150 Produk', [{ sku: 'TC150-A', name: 'TC150 A' }]);
    const mark = logMark();
    const rid = await stockIn(gudang, [{ variant_id: variants[0].id, qty: 7 }]);
    const no = val('select receipt_no from stock_receipts where id = ?', rid);
    const mails = mailsSince(mark).filter((m) => m.subject.startsWith('[Stok Masuk]'));
    expect(mails.length).toBe(1);
    expect(mails[0].subject).toBe(`[Stok Masuk] ${no}`);
    expect(mails[0].raw).toContain('Masuk +7');
    const to = mails[0].to;
    expect(to).toContain(USERS.admin);
    expect(to).toContain(USERS.gudang);
    expect(to).not.toContain(USERS.pembelian);
});
