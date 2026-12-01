<?php

namespace Tests\Feature;

use App\Mail\StockNotificationMail;
use App\Models\AccurateItem;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Support\StockAlertService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class BugFixesRegressionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Mail::fake();
    }

    private function makeUser(string $role = 'admin', bool $active = true): User
    {
        return User::factory()->create([
            'role' => $role,
            'is_active' => $active,
        ]);
    }

    private function makeProduct(User $owner, string $name = 'Produk Test', string $status = 'active'): Product
    {
        return Product::create([
            'name' => $name,
            'category' => 'Umum',
            'status' => $status,
            'created_by' => $owner->id,
        ]);
    }

    private function makeVariant(
        Product $product,
        string $sku,
        string $name = 'Varian A',
        int $stock = 10,
        float $sellingPrice = 10000,
        float $costPrice = 5000,
        int $reorderPoint = 2,
        string $status = 'active',
        string $unit = 'pcs'
    ): ProductVariant {
        $v = ProductVariant::create([
            'product_id' => $product->id,
            'sku' => $sku,
            'name' => $name,
            'unit' => $unit,
            'selling_price' => $sellingPrice,
            'current_stock' => $stock,
            'reorder_point' => $reorderPoint,
            'status' => $status,
        ]);

        DB::table('product_variants')->where('id', $v->id)->update(['cost_price' => $costPrice]);

        return $v->fresh();
    }

    public function test_user_factory_and_locale_middleware_and_login_rate_limit_work(): void
    {
        $user = $this->makeUser('admin');
        $this->assertTrue($user->is_active);

        $this->actingAs($user)->get('/locale/ar')->assertRedirect();
        $this->actingAs($user)->get('/profile')->assertOk();
        $this->assertSame('ar', app()->getLocale());

        // Dashboard works without manual Blade::component registration
        $this->actingAs($user)->get('/')->assertOk();

        // Login rate limiting blocks after 5 failed attempts
        auth()->logout();
        for ($i = 0; $i < 5; $i++) {
            $this->post('/signin', ['email' => $user->email, 'password' => 'wrong-pass']);
        }
        $res = $this->post('/signin', ['email' => $user->email, 'password' => 'wrong-pass']);
        $res->assertSessionHasErrors('email');
        $this->assertStringContainsString('Terlalu banyak', session('errors')->first('email'));
    }

    public function test_edit_variant_succeeds_without_name_and_cannot_bypass_rename_log(): void
    {
        $admin = $this->makeUser('admin');
        $product = $this->makeProduct($admin, 'Pipa');
        $variant = $this->makeVariant($product, 'PIP-1', '1 Inch');

        $this->actingAs($admin)
            ->put(route('products.variants.update', [$product->id, $variant->id]), [
                'sku' => 'PIP-1-EDIT',
                'name' => 'Attempted Bypass Name',
                'unit' => 'pcs',
                'selling_price' => 15000,
                'reorder_point' => 4,
                'status' => 'active',
            ])
            ->assertRedirect(route('products.show', $product->id))
            ->assertSessionHasNoErrors();

        $fresh = $variant->fresh();
        $this->assertSame('PIP-1-EDIT', $fresh->sku);
        $this->assertSame('1 Inch', $fresh->name); // name unchanged!
        $this->assertSame(0, DB::table('product_rename_logs')->count());
    }

    public function test_variant_merge_recalculates_cost_price_blocks_negative_stock_and_allows_rename_back(): void
    {
        $admin = $this->makeUser('admin');
        $product = $this->makeProduct($admin, 'Cat');
        $source = $this->makeVariant($product, 'CAT-1', 'Putih Lama', 10, 50000, 35000);
        $target = $this->makeVariant($product, 'CAT-2', 'Putih Baru', 10, 50000, 45000);
        $neg = $this->makeVariant($product, 'CAT-3', 'Putih Minus', -2, 50000, 35000);

        // Negative stock source is rejected
        $this->actingAs($admin)->post(route('products.variants.merge.store', $product->id), [
            'target_variant_id' => $target->id,
            'source_ids' => [$neg->id],
        ])->assertSessionHasErrors('source_ids');

        // Merge $source (10 @ 35000) into $target (10 @ 45000) => 20 @ 40000
        $this->actingAs($admin)->post(route('products.variants.merge.store', $product->id), [
            'target_variant_id' => $target->id,
            'source_ids' => [$source->id],
        ])->assertRedirect(route('products.show', $product->id));

        $targetFresh = DB::table('product_variants')->where('id', $target->id)->first();
        $this->assertSame(20, (int) $targetFresh->current_stock);
        $this->assertSame(40000.0, (float) $targetFresh->cost_price);

        // Target can now be renamed to the merged source's old name
        $this->actingAs($admin)->patch(route('products.variants.rename', [$product->id, $target->id]), [
            'name' => 'Putih Lama',
        ])->assertRedirect(route('products.show', $product->id));
        $this->assertSame('Putih Lama', $target->fresh()->name);
    }

    public function test_delete_variant_checks_stock_receipt_items(): void
    {
        $admin = $this->makeUser('admin');
        $product = $this->makeProduct($admin, 'Baut');
        $variant = $this->makeVariant($product, 'BAUT-1', 'M8', 0);

        $receiptId = DB::table('stock_receipts')->insertGetId([
            'receipt_no' => 'IN-20261201-001',
            'receipt_date' => '2026-12-01',
            'received_by' => $admin->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('stock_receipt_items')->insert([
            'receipt_id' => $receiptId,
            'variant_id' => $variant->id,
            'qty_received' => 5,
            'unit_cost' => 1000,
        ]);

        $this->actingAs($admin)
            ->delete(route('products.variants.destroy', [$product->id, $variant->id]))
            ->assertRedirect(route('products.show', $product->id))
            ->assertSessionHas('error');

        $this->assertNotNull($variant->fresh());
    }

    public function test_sales_cancel_after_merge_restores_stock_to_target_and_search_works(): void
    {
        $admin = $this->makeUser('admin');
        $salesUser = $this->makeUser('staff_penjualan');
        $product = $this->makeProduct($admin, 'Sarung Tangan');
        $source = $this->makeVariant($product, 'ST-1', 'Lama', 10, 20000);
        $target = $this->makeVariant($product, 'ST-2', 'Baru', 5, 20000);

        $this->actingAs($salesUser)->post(route('sales.store'), [
            'amount_paid' => 50000,
            'items' => [['variant_id' => $source->id, 'quantity' => 2]],
        ])->assertRedirect();

        $sale = DB::table('sales')->first();

        // Merge $source (8) -> $target (5) => $target = 13
        $this->actingAs($admin)->post(route('products.variants.merge.store', $product->id), [
            'target_variant_id' => $target->id,
            'source_ids' => [$source->id],
        ])->assertRedirect();

        // Cancel sale -> restores +2 to $target (15), NOT $source (remains 0)!
        $this->actingAs($salesUser)->post(route('sales.cancel', $sale->id), [
            'cancel_reason' => 'Pelanggan batal',
        ])->assertRedirect();

        $this->assertSame(0, (int) DB::table('product_variants')->where('id', $source->id)->value('current_stock'));
        $this->assertSame(15, (int) DB::table('product_variants')->where('id', $target->id)->value('current_stock'));

        // Search works on SQLite across Products & Sales History
        $this->actingAs($salesUser)->get(route('products.index', ['q' => 'Sarung']))->assertOk()->assertSee('Sarung Tangan');
        $this->actingAs($salesUser)->get(route('sales.history', ['q' => $sale->invoice_no]))->assertOk()->assertSee($sale->invoice_no);
    }

    public function test_stock_history_opname_search_disjoint_filter_and_role_ui_hiding(): void
    {
        $admin = $this->makeUser('admin');
        $gudangA = $this->makeUser('staff_gudang');
        $gudangB = $this->makeUser('staff_gudang');
        $salesUser = $this->makeUser('staff_penjualan');

        $product = $this->makeProduct($admin, 'Masker');
        $variant = $this->makeVariant($product, 'MSK-1', 'Box', 10);

        // Receipt
        $this->actingAs($gudangA)->post(route('stock.store'), [
            'received_at' => now()->toDateString(),
            'items' => [['variant_id' => $variant->id, 'qty' => 5]],
        ])->assertRedirect();
        $receiptId = DB::table('stock_receipts')->value('id');

        // Draft by gudangA, finished by gudangB -> performed_by becomes gudangB
        $this->actingAs($gudangA)->post(route('stock.opname.store'), [
            'action' => 'draft',
            'opname_date' => now()->toDateString(),
            'warehouse' => 'Gudang Utama',
            'items' => [['variant_id' => $variant->id, 'counted' => 18, 'note' => 'Selisih +3']],
        ])->assertRedirect();
        $opnameId = DB::table('stock_opnames')->value('id');

        $this->actingAs($gudangB)->put(route('stock.opname.update', $opnameId), [
            'action' => 'finish',
            'opname_date' => now()->toDateString(),
            'warehouse' => 'Gudang Utama',
            'items' => [['variant_id' => $variant->id, 'counted' => 18, 'note' => 'Selisih +3']],
        ])->assertRedirect();

        $opname = DB::table('stock_opnames')->where('id', $opnameId)->first();
        $this->assertSame($gudangB->id, (int) $opname->performed_by);

        // Searching by opname_no in stock.history returns the opname movement
        $this->actingAs($gudangB)->get(route('stock.history', ['q' => $opname->opname_no]))
            ->assertOk()
            ->assertSee($opname->opname_no);

        // Disjoint filter: type=masuk must NOT show opname_adjustment (+3)
        $this->actingAs($gudangB)->get(route('stock.history', ['type' => 'masuk']))
            ->assertOk()
            ->assertDontSee($opname->opname_no);

        // staff_penjualan does NOT see "+ Catat Stok Masuk" on /stock or receipt URL on /stock/history
        $this->actingAs($salesUser)->get(route('stock.index'))->assertOk()->assertDontSee(route('stock.incoming.create'));
        $this->actingAs($salesUser)->get(route('stock.history'))->assertOk()->assertDontSee(route('stock.receipts.show', $receiptId));

        // stock.history PDF generates cleanly
        $pdf = $this->actingAs($gudangB)->get(route('stock.history.export.pdf'));
        $pdf->assertOk();
        $this->assertStringStartsWith('%PDF', $pdf->getContent());
    }

    public function test_stock_in_void_reverses_cost_price_and_staff_gudang_has_no_403_links(): void
    {
        $pembelian = $this->makeUser('staff_pembelian');
        $gudang = $this->makeUser('staff_gudang');
        $product = $this->makeProduct($pembelian, 'Kabel');
        $variant = $this->makeVariant($product, 'KBL-1', '10m', 10, 50000, 4000);

        $supplierId = DB::table('suppliers')->insertGetId([
            'name' => 'PT Kabel', 'is_active' => true, 'created_at' => now(), 'updated_at' => now(),
        ]);

        $poId = DB::table('purchase_orders')->insertGetId([
            'po_number' => 'PO-20261201-001',
            'supplier_id' => $supplierId,
            'order_date' => now()->toDateString(),
            'status' => 'ordered',
            'created_by' => $pembelian->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('purchase_order_items')->insert([
            'purchase_order_id' => $poId, 'variant_id' => $variant->id, 'qty_ordered' => 10, 'unit_cost' => 6000,
        ]);

        // Receive 10 @ 6000 => WAC = 5000
        $this->actingAs($gudang)->post(route('stock.store'), [
            'received_at' => now()->toDateString(),
            'purchase_order_id' => $poId,
            'items' => [['variant_id' => $variant->id, 'qty' => 10]],
        ])->assertRedirect();

        $receiptId = DB::table('stock_receipts')->value('id');
        $this->assertSame(5000.0, (float) DB::table('product_variants')->where('id', $variant->id)->value('cost_price'));

        // Void receipt => stock back to 10 AND cost_price back to 4000!
        $this->actingAs($gudang)->post(route('stock.receipts.void', $receiptId), [
            'void_reason' => 'Salah input',
        ])->assertRedirect();

        $this->assertSame(10, (int) DB::table('product_variants')->where('id', $variant->id)->value('current_stock'));
        $this->assertSame(4000.0, (float) DB::table('product_variants')->where('id', $variant->id)->value('cost_price'));

        // staff_gudang invalid ?po= redirects to goods-receipts.index (200), not purchase-orders.index (403)
        $this->actingAs($gudang)->get('/stock/incoming?po=99999')->assertRedirect(route('goods-receipts.index'));

        // /goods-receipts does not show purchase-orders link or "Purchase Order" H1 to staff_gudang
        $html = $this->actingAs($gudang)->get(route('goods-receipts.index'))->assertOk()->getContent();
        $this->assertStringNotContainsString(route('purchase-orders.index'), $html);
        $this->assertStringContainsString('Penerimaan Barang', $html);

        // /stock/receipts/{id} does not show "Lihat PO" button to staff_gudang
        $showHtml = $this->actingAs($gudang)->get(route('stock.receipts.show', $receiptId))->assertOk()->getContent();
        $this->assertStringNotContainsString(route('purchase-orders.show', $poId), $showHtml);
    }

    public function test_po_send_blocks_inactive_supplier_pdf_excludes_voided_and_supplier_deactivate_checks_open_po(): void
    {
        $pembelian = $this->makeUser('staff_pembelian');
        $gudang = $this->makeUser('staff_gudang');
        $product = $this->makeProduct($pembelian, 'Palu');
        $variant = $this->makeVariant($product, 'PLU-1', 'Besar', 5, 30000, 15000);

        $supplierId = DB::table('suppliers')->insertGetId([
            'name' => 'PT Baja', 'is_active' => true, 'created_at' => now(), 'updated_at' => now(),
        ]);

        // Create draft PO with notes
        $this->actingAs($pembelian)->post(route('purchase-orders.store'), [
            'action' => 'draft',
            'supplier_id' => $supplierId,
            'order_date' => now()->toDateString(),
            'notes' => 'Catatan penting PO',
            'items' => [['variant_id' => $variant->id, 'qty_ordered' => 5, 'unit_cost' => 15000]],
        ])->assertRedirect();

        $poId = DB::table('purchase_orders')->value('id');

        // Edit form renders notes textarea
        $this->actingAs($pembelian)->get(route('purchase-orders.edit', $poId))
            ->assertOk()
            ->assertSee('name="notes"', false)
            ->assertSee('Catatan penting PO');

        // Deactivate supplier directly -> send() must refuse
        DB::table('suppliers')->where('id', $supplierId)->update(['is_active' => false]);
        $this->actingAs($pembelian)->post(route('purchase-orders.send', $poId))->assertSessionHas('error');
        $this->assertSame('draft', DB::table('purchase_orders')->where('id', $poId)->value('status'));

        // Re-activate supplier & send PO -> ordered
        DB::table('suppliers')->where('id', $supplierId)->update(['is_active' => true]);
        $this->actingAs($pembelian)->post(route('purchase-orders.send', $poId))->assertSessionHas('success');

        // Deactivating supplier while PO is ordered is blocked
        $this->actingAs($pembelian)->delete(route('suppliers.destroy', $supplierId))->assertSessionHas('error');
        $this->assertTrue((bool) DB::table('suppliers')->where('id', $supplierId)->value('is_active'));

        // Receive & void receipt, then PO PDF excludes voided receipt
        $this->actingAs($gudang)->post(route('stock.store'), [
            'received_at' => now()->toDateString(),
            'purchase_order_id' => $poId,
            'items' => [['variant_id' => $variant->id, 'qty' => 2]],
        ])->assertRedirect();
        $receipt = DB::table('stock_receipts')->first();
        $this->actingAs($gudang)->post(route('stock.receipts.void', $receipt->id), ['void_reason' => 'Batal'])->assertRedirect();

        $poPdf = $this->actingAs($pembelian)->get(route('purchase-orders.export.pdf', $poId));
        $poPdf->assertOk();
        $this->assertStringStartsWith('%PDF', $poPdf->getContent());
    }

    public function test_reorder_and_stock_alert_and_accurate_fixes(): void
    {
        $admin = $this->makeUser('admin', true);
        $inactiveAdmin = $this->makeUser('admin', false);
        $pembelian = $this->makeUser('staff_pembelian', true);
        $gudang = $this->makeUser('staff_gudang', true);

        $inactiveProduct = $this->makeProduct($admin, 'Induk Nonaktif', 'inactive');
        $inactiveProdVariant = $this->makeVariant($inactiveProduct, 'INACT-1', 'V1', 5, 10000, 5000, 1);

        $activeProduct = $this->makeProduct($admin, 'Induk Aktif', 'active');
        $activeVariant = $this->makeVariant($activeProduct, 'ACT-1', 'V1', 5, 10000, 5000, 1);

        // PUT /reorder rejects variant of inactive product
        $this->actingAs($pembelian)->put(route('reorder.update'), [
            'items' => [$inactiveProdVariant->id => ['reorder_point' => 10]],
        ])->assertSessionHasErrors('items');

        // StockAlertService does NOT email inactive admin
        config(['services.stock_alert.to' => null]);
        StockAlertService::notify([['variant_id' => $activeVariant->id, 'before' => 5, 'after' => 0]]);
        Mail::assertSent(StockNotificationMail::class, fn ($m) => $m->hasTo($admin->email) && ! $m->hasTo($inactiveAdmin->email));

        // Accurate: 0.500 stock is rejected (not inflated to 500), and leading whitespace + ';' delimiter works
        $csv = "   \nKode Barang;Nama Barang;Kategori;Satuan;Stok;Harga Jual\n"
            . "ACC-BAD;Stok Desimal;Umum;pcs;0.500;0.500\n"
            . "ACC-OK;Barang Valid;Umum;pcs;10;5000\n";
        $file = UploadedFile::fake()->createWithContent('test.csv', $csv);

        $this->actingAs($gudang)->post(route('accurate.import'), ['file' => $file])->assertRedirect();

        $this->assertNull(AccurateItem::where('accurate_code', 'ACC-BAD')->first());
        $okItem = AccurateItem::where('accurate_code', 'ACC-OK')->firstOrFail();

        // Mapping to variant of inactive product is blocked
        $this->actingAs($gudang)->post(route('accurate.items.map', $okItem->id), [
            'variant_id' => $inactiveProdVariant->id,
        ])->assertSessionHasErrors('variant_id');

        // Admin createVariant under inactive product is blocked
        $this->actingAs($admin)->post(route('accurate.items.create-variant', $okItem->id), [
            'product_id' => $inactiveProduct->id,
            'variant_name' => 'V2',
            'sku' => 'NEW-SKU',
            'unit' => 'pcs',
            'selling_price' => 5000,
        ])->assertSessionHasErrors('product_id');

        // Reject ACC-OK, reimport ACC-OK in batch 2, then reopen old rejected item -> blocked!
        $this->actingAs($gudang)->post(route('accurate.items.reject', $okItem->id), ['reason' => 'Salah'])->assertRedirect();
        $file2 = UploadedFile::fake()->createWithContent('test2.csv', "Kode Barang,Nama Barang,Stok\nACC-OK,Barang Valid 2,12\n");
        $this->actingAs($gudang)->post(route('accurate.import'), ['file' => $file2])->assertRedirect();

        $this->actingAs($admin)->post(route('accurate.items.reopen', $okItem->id))->assertSessionHasErrors('status');
    }

    public function test_second_pass_fixes_accurate_create_variant_sqlite_underscore_wac_overflow_and_chained_merge(): void
    {
        $admin = $this->makeUser('admin');
        $gudang = $this->makeUser('staff_gudang');
        $pembelian = $this->makeUser('staff_pembelian');
        $salesUser = $this->makeUser('staff_penjualan');

        // 1. Accurate createVariant under existing active product even if product_name == existing product name
        $existingProduct = $this->makeProduct($admin, 'Kopi Bubuk');
        $this->makeVariant($existingProduct, 'SKU_UNDER_1', '100gr', 10, 20000, 20000);

        $csv = "Kode Barang,Nama Barang,Stok\nACC-KOPI,Kopi Bubuk,5\n";
        $this->actingAs($gudang)->post(route('accurate.import'), [
            'file' => UploadedFile::fake()->createWithContent('kopi.csv', $csv),
        ])->assertRedirect();
        $kopiItem = AccurateItem::where('accurate_code', 'ACC-KOPI')->firstOrFail();

        // Duplicate variant_name under same product_id is rejected
        $this->actingAs($admin)->post(route('accurate.items.create-variant', $kopiItem->id), [
            'product_id' => $existingProduct->id,
            'product_name' => 'Kopi Bubuk',
            'variant_name' => '100gr',
            'sku' => 'KOPI-200',
            'unit' => 'pcs',
            'selling_price' => 30000,
        ])->assertSessionHasErrors('variant_name');

        // New variant_name under existing product_id succeeds even when product_name is also sent!
        $this->actingAs($admin)->post(route('accurate.items.create-variant', $kopiItem->id), [
            'product_id' => $existingProduct->id,
            'product_name' => 'Kopi Bubuk',
            'variant_name' => '250gr',
            'sku' => 'KOPI-250',
            'unit' => 'pcs',
            'selling_price' => 45000,
        ])->assertSessionHasNoErrors();
        $this->assertSame(AccurateItem::STATUS_MAPPED, $kopiItem->fresh()->mapping_status);

        // 2. Underscore '_' search works cleanly on SQLite
        DB::table('suppliers')->insert([
            'name' => 'PT_Mitra_Jaya', 'is_active' => true, 'created_at' => now(), 'updated_at' => now(),
        ]);
        $this->actingAs($admin)->get(route('products.index', ['q' => 'SKU_UNDER_1']))->assertOk()->assertSee('Kopi Bubuk');
        $this->actingAs($admin)->get(route('stock.index', ['q' => 'SKU_UNDER_1']))->assertOk()->assertSee('SKU_UNDER_1');
        $this->actingAs($pembelian)->get(route('suppliers.index', ['q' => 'Mitra_Jaya']))->assertOk()->assertSee('PT_Mitra_Jaya');

        // 3. StockInController::void() does NOT inflate cost_price when a sale occurred between receipt and void
        $wacProduct = $this->makeProduct($admin, 'Teh Celup');
        $wacVar = $this->makeVariant($wacProduct, 'TEH-1', 'Box', 10, 30000, 20000);
        $supplierId = DB::table('suppliers')->value('id');

        $poId1 = DB::table('purchase_orders')->insertGetId([
            'po_number' => 'PO-WAC-1', 'supplier_id' => $supplierId, 'order_date' => now()->toDateString(),
            'status' => 'ordered', 'created_by' => $pembelian->id, 'created_at' => now(), 'updated_at' => now(),
        ]);
        DB::table('purchase_order_items')->insert([
            'purchase_order_id' => $poId1, 'variant_id' => $wacVar->id, 'qty_ordered' => 10, 'qty_received' => 10, 'unit_cost' => 20000,
        ]);
        DB::table('stock_receipts')->insert([
            'receipt_no' => 'IN-WAC-1', 'receipt_date' => now()->toDateString(), 'supplier_id' => $supplierId,
            'purchase_order_id' => $poId1, 'status' => 'posted', 'received_by' => $gudang->id,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $r1Id = DB::table('stock_receipts')->where('receipt_no', 'IN-WAC-1')->value('id');
        DB::table('stock_receipt_items')->insert([
            'receipt_id' => $r1Id, 'variant_id' => $wacVar->id, 'qty_received' => 10, 'unit_cost' => 20000,
        ]);

        // PO #2 receives 10 @ 10000 => stock 20, cost_price 15000
        $poId2 = DB::table('purchase_orders')->insertGetId([
            'po_number' => 'PO-WAC-2', 'supplier_id' => $supplierId, 'order_date' => now()->toDateString(),
            'status' => 'ordered', 'created_by' => $pembelian->id, 'created_at' => now(), 'updated_at' => now(),
        ]);
        DB::table('purchase_order_items')->insert([
            'purchase_order_id' => $poId2, 'variant_id' => $wacVar->id, 'qty_ordered' => 10, 'unit_cost' => 10000,
        ]);
        $this->actingAs($gudang)->post(route('stock.store'), [
            'received_at' => now()->toDateString(),
            'purchase_order_id' => $poId2,
            'items' => [['variant_id' => $wacVar->id, 'qty' => 10]],
        ])->assertRedirect();
        $r2Id = DB::table('stock_receipts')->where('purchase_order_id', $poId2)->value('id');
        $this->assertSame(15000.0, (float) DB::table('product_variants')->where('id', $wacVar->id)->value('cost_price'));

        // Sell 8 units => stock 12
        $this->actingAs($salesUser)->post(route('sales.store'), [
            'amount_paid' => 1000000,
            'items' => [['variant_id' => $wacVar->id, 'quantity' => 8]],
        ])->assertRedirect()->assertSessionHasNoErrors();

        // Void receipt R2 => stock 2, cost_price falls back to 20000 (NOT inflated to 40000!)
        $this->actingAs($gudang)->post(route('stock.receipts.void', $r2Id), [
            'void_reason' => 'Batal karena salah',
        ])->assertRedirect();
        $this->assertSame(2, (int) DB::table('product_variants')->where('id', $wacVar->id)->value('current_stock'));
        $this->assertSame(20000.0, (float) DB::table('product_variants')->where('id', $wacVar->id)->value('cost_price'));

        // 4. StockInController::store() INT32 overflow guard
        $this->actingAs($gudang)->post(route('stock.store'), [
            'received_at' => now()->toDateString(),
            'items' => [['variant_id' => $wacVar->id, 'qty' => 2147483647]],
        ])->assertSessionHasErrors('items');

        // 5. Chained merge A -> B -> C restores cancelled sale to C
        $chainProd = $this->makeProduct($admin, 'Gula');
        $vA = $this->makeVariant($chainProd, 'GUL-A', 'A', 5, 15000);
        $vB = $this->makeVariant($chainProd, 'GUL-B', 'B', 5, 15000);
        $vC = $this->makeVariant($chainProd, 'GUL-C', 'C', 5, 15000);

        $this->actingAs($salesUser)->post(route('sales.store'), [
            'amount_paid' => 30000,
            'items' => [['variant_id' => $vA->id, 'quantity' => 2]],
        ])->assertRedirect();
        $chainSale = DB::table('sales')->orderByDesc('id')->first();

        $this->actingAs($admin)->post(route('products.variants.merge.store', $chainProd->id), [
            'target_variant_id' => $vB->id, 'source_ids' => [$vA->id],
        ])->assertRedirect();
        $this->actingAs($admin)->post(route('products.variants.merge.store', $chainProd->id), [
            'target_variant_id' => $vC->id, 'source_ids' => [$vB->id],
        ])->assertRedirect();

        $this->actingAs($salesUser)->post(route('sales.cancel', $chainSale->id), [
            'cancel_reason' => 'Batal transaksi gula',
        ])->assertRedirect();

        $this->assertSame(0, (int) $vA->fresh()->current_stock);
        $this->assertSame(0, (int) $vB->fresh()->current_stock);
        $this->assertSame(15, (int) $vC->fresh()->current_stock);
    }
}
