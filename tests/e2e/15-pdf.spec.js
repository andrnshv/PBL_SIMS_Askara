// SC-18 Ekspor PDF — TC-185 s.d. TC-190 (docs/05 §2.18)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { Actor } from './lib/actor.js';
import { val, q } from './lib/db.js';
import { USERS, day } from './lib/env.js';
import { pdfText } from './lib/evidence.js';

let gudang, penjualan, pembelian;
test.beforeAll(async () => {
    gudang = await Actor.login(USERS.gudang);
    penjualan = await Actor.login(USERS.penjualan);
    pembelian = await Actor.login(USERS.pembelian);
});
test.afterAll(async () => {
    for (const a of [gudang, penjualan, pembelian]) await a?.dispose();
});

/** Unduh PDF, simpan sebagai bukti, kembalikan {status, type, text}. */
async function pdf(actor, url, name) {
    const r = await actor.get(url);
    const buf = await r.body();
    const out = { status: r.status, type: r.headers['content-type'] || '', isPdf: buf.slice(0, 4).toString() === '%PDF', text: '' };
    if (out.isPdf) {
        out.text = await pdfText(buf);
        const file = test.info().outputPath(`${name}.pdf`);
        fs.writeFileSync(file, buf);
        await test.info().attach(`${name}.pdf`, { path: file, contentType: 'application/pdf' });
    }
    return out;
}

const fmt = (n) => Number(n).toLocaleString('id-ID');

test('TC-185 [PDF-001] PDF laporan penjualan sesuai filter; ringkasan hanya transaksi selesai', async () => {
    const inv104 = val("select s.invoice_no from sales s join sale_items i on i.sale_id = s.id join product_variants v on v.id = i.variant_id where v.sku = 'TC104-A' order by s.id limit 1");
    const inv105 = val("select s.invoice_no from sales s join sale_items i on i.sale_id = s.id join product_variants v on v.id = i.variant_id where v.sku = 'TC105-A' order by s.id limit 1");
    expect(inv104 && inv105, 'prasyarat TC-104, TC-105').toBeTruthy();
    const p = await pdf(penjualan, `/sales/history/export/pdf?start=${day(0)}&end=${day(0)}`, 'TC-185-laporan-penjualan');
    expect(p.status).toBe(200);
    expect(p.type).toMatch(/application\/pdf/);
    expect(p.isPdf).toBe(true);
    const total = Number(val("select count(*) from sales where date(sale_date) = date('now','localtime')"));
    test.info().annotations.push({ type: 'catatan', description: `Transaksi hari ini: ${total} (PDF membatasi detail 50 baris).` });
    if (total <= 50) {
        expect(p.text).toContain(inv104);
        expect(p.text).toContain(inv105);
    }
    const rev = Number(val("select coalesce(sum(total_amount),0) from sales where status = 'completed' and date(sale_date) = date('now','localtime')"));
    expect(p.text).toContain(fmt(rev));
});

test('TC-186 [PDF-002] PDF riwayat stok terfilter jenis masuk', async () => {
    const p = await pdf(gudang, '/stock/history/export/pdf?type=masuk', 'TC-186-riwayat-stok');
    expect(p.status).toBe(200);
    expect(p.isPdf).toBe(true);
    expect(p.text).toMatch(/IN-\d{8}-\d{3}/);
    expect(p.text).not.toMatch(/INV-\d{14}/);
});

test('TC-187 [PDF-003] PDF bukti penerimaan aktif dan yang dibatalkan', async () => {
    const r87 = val("select r.id from stock_receipts r join stock_receipt_items i on i.receipt_id = r.id join product_variants v on v.id = i.variant_id where v.sku = 'TC087-A'");
    const r97 = val("select r.id from stock_receipts r join stock_receipt_items i on i.receipt_id = r.id join product_variants v on v.id = i.variant_id where v.sku = 'TC097-A'");
    const a = await pdf(gudang, `/stock/receipts/${r87}/export/pdf`, 'TC-187-penerimaan-aktif');
    const b = await pdf(gudang, `/stock/receipts/${r97}/export/pdf`, 'TC-187-penerimaan-batal');
    expect([a.status, b.status]).toEqual([200, 200]);
    expect(a.isPdf && b.isPdf).toBe(true);
    expect(b.text).toMatch(/dibatalkan|DIBATALKAN|void/i);
});

test('TC-188 [PDF-004] PDF opname selesai', async () => {
    const id = val("select o.id from stock_opnames o join stock_opname_items i on i.opname_id = o.id join product_variants v on v.id = i.variant_id where v.sku = 'TC124-A'");
    const no = val('select opname_no from stock_opnames where id = ?', id);
    const p = await pdf(gudang, `/stock/opname/${id}/export/pdf`, 'TC-188-opname');
    expect(p.status).toBe(200);
    expect(p.isPdf).toBe(true);
    expect(p.text).toContain(no);
    expect(p.text).toContain('TC124-A');
    expect(p.text).toContain('TC124-B');
});

test('TC-189 [PDF-005] PDF opname draft ditolak', async () => {
    const id = val("select id from stock_opnames where notes = 'TC130 draft'");
    expect(id, 'prasyarat TC-130').toBeTruthy();
    const r = await gudang.get(`/stock/opname/${id}/export/pdf`);
    expect(r.status).toBe(403);
});

test('TC-190 [PDF-006] PDF PO tidak mencantumkan penerimaan yang dibatalkan', async () => {
    const po88 = val("select id from purchase_orders where supplier_id = (select id from suppliers where name = 'TC088 Supplier')");
    const in88 = q('select receipt_no from stock_receipts where purchase_order_id = ?', po88).map((r) => r.receipt_no);
    const po2 = val("select id from purchase_orders where supplier_id = (select id from suppliers where name = 'TC090 Supplier') order by id desc limit 1");
    const voided = val("select receipt_no from stock_receipts where purchase_order_id = ? and status = 'voided'", po2);
    expect(voided, 'prasyarat TC-099').toBeTruthy();
    const a = await pdf(pembelian, `/purchase-orders/${po88}/export/pdf`, 'TC-190-po-aktif');
    const b = await pdf(pembelian, `/purchase-orders/${po2}/export/pdf`, 'TC-190-po-void');
    expect([a.status, b.status]).toEqual([200, 200]);
    for (const n of in88) expect(a.text).toContain(n);
    expect(b.text).not.toContain(voided);
});
