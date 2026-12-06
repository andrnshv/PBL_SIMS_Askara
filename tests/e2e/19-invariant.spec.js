// SC-22 — TC-199 [INT-003] dijalankan PALING AKHIR setelah seluruh TC lain (docs/05 §3.3).
import { test, expect } from '@playwright/test';
import { q } from './lib/db.js';

test('TC-199 [INT-003] Stok setiap varian = Σ qty_change dan tidak ada stok negatif', async () => {
    const rows = q(`
        select v.id, v.sku, v.current_stock, coalesce(sum(m.qty_change), 0) as total_change
        from product_variants v
        left join stock_movements m on m.variant_id = v.id
        group by v.id, v.sku, v.current_stock
    `);
    const mismatch = rows.filter((r) => Number(r.current_stock) !== Number(r.total_change));
    const negative = rows.filter((r) => Number(r.current_stock) < 0);
    test.info().annotations.push({ type: 'cakupan', description: `${rows.length} varian diperiksa` });
    expect(mismatch.map((r) => `${r.sku}: stok ${r.current_stock}, Σ pergerakan ${r.total_change}`)).toEqual([]);
    expect(negative.map((r) => `${r.sku}: ${r.current_stock}`)).toEqual([]);
});
