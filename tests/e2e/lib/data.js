// Helper prasyarat H-02 s.d. H-08 (docs/05 §1.4). Semua data dibuat MELALUI ENDPOINT APLIKASI (DU-03).
import { idFrom } from './actor.js';
import { one, val, variantBySku, productByName } from './db.js';
import { day } from './env.js';

function must(cond, msg, res) {
    if (!cond) {
        const extra = res ? ` [status ${res.status}, url ${res.url}, location ${res.location}] ${String(res.text).slice(0, 400)}` : '';
        throw new Error(`Prasyarat gagal: ${msg}${extra}`);
    }
}

/** H-02 */
export async function createProduct(admin, name, { category = 'E2E', description = '', status = 'active' } = {}) {
    const res = await admin.send('POST', '/products', { name, category, description, status }, { referer: '/products/create' });
    const p = productByName(name);
    must(p, `produk "${name}" tidak terbentuk`, res);
    return p;
}

/** H-03 */
export async function createVariant(admin, productId, { sku, name, unit = 'pcs', price = 10000, reorder = 5, status = 'active' }) {
    const res = await admin.send(
        'POST',
        `/products/${productId}/variants`,
        { sku, name: name ?? sku, unit, selling_price: price, reorder_point: reorder, status },
        { referer: `/products/${productId}/variants/create` },
    );
    const v = variantBySku(sku);
    must(v, `varian "${sku}" tidak terbentuk`, res);
    return v;
}

/** Produk + varian sekaligus. variants: [{sku, name, unit, price, reorder}] */
export async function productWithVariants(admin, name, variants, opts = {}) {
    const p = await createProduct(admin, name, opts);
    const vs = [];
    for (const v of variants) vs.push(await createVariant(admin, p.id, v));
    return { product: p, variants: vs };
}

/** H-04 — stok masuk tanpa PO. items: [{variant_id, qty}] */
export async function stockIn(gudang, items, { supplier_id, notes, delivery_ref } = {}) {
    const res = await gudang.send(
        'POST',
        '/stock/incoming',
        { received_at: day(0), warehouse: 'Gudang Utama', supplier_id, notes, delivery_ref, items },
        { referer: '/stock/incoming', follow: false },
    );
    const id = idFrom(res.location, /\/stock\/receipts\/(\d+)/);
    must(id, 'stok masuk gagal', res);
    return id;
}

/** H-05 */
export async function createSupplier(pembelian, name, extra = {}) {
    const res = await pembelian.send('POST', '/suppliers', { name, ...extra }, { referer: '/suppliers/create' });
    const s = one('select * from suppliers where name = ?', name);
    must(s, `supplier "${name}" tidak terbentuk`, res);
    return s;
}

/** H-06 — items: [{variant_id, qty, cost}] ; action: 'send' | 'draft' */
export async function createPO(pembelian, supplierId, items, { action = 'send', order_date = day(0), expected_date, notes } = {}) {
    const res = await pembelian.send(
        'POST',
        '/purchase-orders',
        {
            action,
            supplier_id: supplierId,
            order_date,
            expected_date,
            notes,
            items: items.map((i) => ({ variant_id: i.variant_id, qty_ordered: i.qty, unit_cost: i.cost })),
        },
        { referer: '/purchase-orders/create', follow: false },
    );
    const id = idFrom(res.location, /\/purchase-orders\/(\d+)$/);
    must(id, 'PO gagal dibuat', res);
    return id;
}

/** H-07 — items: [{variant_id, qty}] */
export async function receivePO(gudang, poId, items, { notes } = {}) {
    const res = await gudang.send(
        'POST',
        '/stock/incoming',
        { received_at: day(0), warehouse: 'Gudang Utama', purchase_order_id: poId, notes, items },
        { referer: `/stock/incoming?po=${poId}`, follow: false },
    );
    const id = idFrom(res.location, /\/stock\/receipts\/(\d+)/);
    must(id, `penerimaan PO ${poId} gagal`, res);
    return id;
}

/** H-08 — items: [{variant_id, quantity}] */
export async function sell(penjualan, items, paid = 10_000_000) {
    const before = Number(val('select coalesce(max(id),0) from sales'));
    const res = await penjualan.send('POST', '/sales', { amount_paid: paid, items }, { referer: '/sales', follow: false });
    const id = Number(val('select coalesce(max(id),0) from sales'));
    must(id > before, 'penjualan gagal', res);
    return id;
}

export async function cancelSale(penjualan, saleId, reason = 'Pembatalan uji E2E') {
    return penjualan.send('POST', `/sales/history/${saleId}/cancel`, { cancel_reason: reason }, { referer: `/sales/history/${saleId}` });
}

export async function voidReceipt(gudang, receiptId, reason = 'Pembatalan uji E2E') {
    return gudang.send('POST', `/stock/receipts/${receiptId}/void`, { void_reason: reason }, { referer: `/stock/receipts/${receiptId}` });
}

/** Ubah status varian lewat formulir ubah varian (Admin). */
export async function setVariantStatus(admin, sku, status) {
    const v = variantBySku(sku);
    return admin.send(
        'PUT',
        `/products/${v.product_id}/variants/${v.id}`,
        { sku: v.sku, unit: v.unit, selling_price: v.selling_price, reorder_point: v.reorder_point, status },
        { referer: `/products/${v.product_id}/variants/${v.id}/edit` },
    );
}

export async function setProductStatus(admin, productId, status) {
    const p = one('select * from products where id = ?', productId);
    return admin.send(
        'PUT',
        `/products/${productId}`,
        { category: p.category ?? '', description: p.description ?? '', status },
        { referer: `/products/${productId}/edit` },
    );
}

export async function mergeVariants(admin, productId, targetId, sourceIds, reason = 'Merge uji E2E') {
    return admin.send(
        'POST',
        `/products/${productId}/variants/merge`,
        { target_variant_id: targetId, source_ids: sourceIds, reason },
        { referer: `/products/${productId}/variants/merge` },
    );
}

/** Opname: items [{variant_id, counted, note}] ; action draft|finish */
export async function opname(gudang, items, { action = 'finish', notes = '', id } = {}) {
    const url = id ? `/stock/opname/${id}` : '/stock/opname';
    const res = await gudang.send(
        id ? 'PUT' : 'POST',
        url,
        { action, opname_date: day(0), warehouse: 'Gudang Utama', notes, items },
        { referer: id ? `/stock/opname/${id}/edit` : '/stock/opname/create', follow: false },
    );
    const oid = idFrom(res.location, /\/stock\/opname\/(\d+)/);
    return { res, id: oid };
}

export { variantBySku, productByName };
