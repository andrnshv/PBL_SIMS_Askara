// SC-23 Transaksi bersamaan — TC-200 s.d. TC-202 (docs/05 §2.21).
// PK-02: `php artisan serve` di Windows hanya satu proses. Untuk paralelisme nyata dijalankan DUA instance
// tambahan (port 8011 & 8012) ke DB SQLite dan folder sesi yang sama; satu sesi login (cookie tidak
// dipisahkan per port) mengirim permintaan ke kedua instance secara bersamaan.
// Catatan BT-01/BT-05: SQLite mengabaikan lockForUpdate(); hasil membuktikan invarian data, bukan
// mekanisme penguncian baris PostgreSQL.
import { test, expect } from '@playwright/test';
import { spawn, execSync } from 'node:child_process';
import { Actor } from './lib/actor.js';
import { val, q, stockOf } from './lib/db.js';
import { USERS, ROOT, assertSafeEnvironment } from './lib/env.js';
import { productWithVariants, stockIn, sell } from './lib/data.js';

const PORTS = [8011, 8012];
const procs = [];

async function waitUp(port) {
    for (let i = 0; i < 60; i++) {
        try {
            const g = await Actor.guest(`http://127.0.0.1:${port}`);
            const r = await g.get('/signin');
            await g.dispose();
            if (r.status === 200) return;
        } catch {
            /* belum siap */
        }
        await new Promise((r) => setTimeout(r, 500));
    }
    throw new Error(`Server ${port} tidak siap`);
}

test.beforeAll(async () => {
    test.setTimeout(120_000);
    assertSafeEnvironment();
    for (const port of PORTS) {
        const p = spawn('php', ['artisan', 'serve', '--env=e2e', `--port=${port}`, '--no-reload'], { cwd: ROOT, stdio: 'ignore', windowsHide: true });
        procs.push(p);
        await waitUp(port);
    }
});

test.afterAll(async () => {
    for (const p of procs) {
        try {
            execSync(`taskkill /PID ${p.pid} /T /F`, { stdio: 'ignore' });
        } catch {
            /* sudah berhenti */
        }
    }
});

/** Kirim formulir yang sama ke kedua instance secara bersamaan dengan satu sesi. */
async function parallel(actor, url, data, referer) {
    const token = await actor.token(referer);
    const clones = await Promise.all(PORTS.map((p) => Actor.cloneTo(actor, `http://127.0.0.1:${p}`)));
    const form = { _token: token, ...data };
    const results = await Promise.all(
        clones.map((c) => c.ctx.post(url, { form, headers: { Referer: `http://127.0.0.1:8010${referer}` }, maxRedirects: 0, failOnStatusCode: false }).then((r) => r.status())),
    );
    for (const c of clones) await c.dispose();
    test.info().annotations.push({ type: 'status HTTP paralel', description: results.join(', ') });
    return results;
}

test('TC-200 [CON-001] Dua checkout bersamaan atas stok terakhir', async () => {
    const admin = await Actor.login(USERS.admin);
    const gudang = await Actor.login(USERS.gudang);
    const penjualan = await Actor.login(USERS.penjualan);
    const { variants } = await productWithVariants(admin, 'TC200 Produk', [{ sku: 'TC200-A', name: 'TC200 A', reorder: 0 }]);
    const v = variants[0];
    await stockIn(gudang, [{ variant_id: v.id, qty: 1 }]);
    await parallel(penjualan, '/sales', { amount_paid: '100000', 'items[0][variant_id]': String(v.id), 'items[0][quantity]': '1' }, '/sales');
    for (const a of [admin, gudang, penjualan]) await a.dispose();
    expect(stockOf('TC200-A')).toBe(0);
    expect(Number(val('select count(*) from sale_items where variant_id = ?', v.id))).toBe(1);
    expect(q("select id from stock_movements where variant_id = ? and movement_type = 'sale'", v.id).length).toBe(1);
});

test('TC-201 [CON-002] Dua pembatalan bersamaan atas transaksi yang sama', async () => {
    const admin = await Actor.login(USERS.admin);
    const gudang = await Actor.login(USERS.gudang);
    const penjualan = await Actor.login(USERS.penjualan);
    const { variants } = await productWithVariants(admin, 'TC201 Produk', [{ sku: 'TC201-A', name: 'TC201 A', reorder: 0 }]);
    const v = variants[0];
    await stockIn(gudang, [{ variant_id: v.id, qty: 5 }]);
    const sid = await sell(penjualan, [{ variant_id: v.id, quantity: 2 }]);
    expect(stockOf('TC201-A')).toBe(3);
    await parallel(penjualan, `/sales/history/${sid}/cancel`, { cancel_reason: 'Uji bersamaan' }, `/sales/history/${sid}`);
    for (const a of [admin, gudang, penjualan]) await a.dispose();
    expect(stockOf('TC201-A')).toBe(5);
    expect(q("select id from stock_movements where reference_id = ? and movement_type = 'sale_cancel'", sid).length).toBe(1);
});

test('TC-202 [CON-003] Dua void bersamaan atas penerimaan yang sama', async () => {
    const admin = await Actor.login(USERS.admin);
    const gudang = await Actor.login(USERS.gudang);
    const { variants } = await productWithVariants(admin, 'TC202 Produk', [{ sku: 'TC202-A', name: 'TC202 A', reorder: 0 }]);
    const v = variants[0];
    await stockIn(gudang, [{ variant_id: v.id, qty: 2 }]);
    const rid = await stockIn(gudang, [{ variant_id: v.id, qty: 5 }]);
    expect(stockOf('TC202-A')).toBe(7);
    await parallel(gudang, `/stock/receipts/${rid}/void`, { void_reason: 'Uji bersamaan' }, `/stock/receipts/${rid}`);
    for (const a of [admin, gudang]) await a.dispose();
    expect(stockOf('TC202-A')).toBe(2);
    expect(q("select id from stock_movements where reference_id = ? and movement_type = 'receipt_void'", rid).length).toBe(1);
});
