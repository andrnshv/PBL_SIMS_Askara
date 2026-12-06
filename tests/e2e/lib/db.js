// Akses SQLite uji. q()/one() = BACA-SAJA ([DB]). dbSet() hanya untuk kondisi DU-04
// (tidak ada antarmuka di aplikasi), dan tetap dijaga oleh assertSafeEnvironment().
import { DatabaseSync } from 'node:sqlite';
import { dbPath } from './env.js';

function withRetry(fn) {
    let last;
    for (let i = 0; i < 20; i++) {
        try {
            return fn();
        } catch (e) {
            last = e;
            if (!/locked|busy/i.test(String(e.message))) throw e;
            Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
        }
    }
    throw last;
}

export function q(sql, ...params) {
    return withRetry(() => {
        const db = new DatabaseSync(dbPath(), { readOnly: true });
        try {
            return db.prepare(sql).all(...params).map((r) => ({ ...r }));
        } finally {
            db.close();
        }
    });
}

export function one(sql, ...params) {
    return q(sql, ...params)[0];
}

export function val(sql, ...params) {
    const row = one(sql, ...params);
    return row ? Object.values(row)[0] : undefined;
}

/** [DB-SET] — hanya untuk kondisi tanpa antarmuka (DU-04). */
export function dbSet(sql, ...params) {
    return withRetry(() => {
        const db = new DatabaseSync(dbPath());
        try {
            return db.prepare(sql).run(...params);
        } finally {
            db.close();
        }
    });
}

export const variantBySku = (sku) => one('select * from product_variants where sku = ?', sku);
export const productByName = (name) => one('select * from products where name = ?', name);
export const stockOf = (sku) => Number(val('select current_stock from product_variants where sku = ?', sku));
export const movementsOf = (variantId) =>
    q('select * from stock_movements where variant_id = ? order by id', variantId);
