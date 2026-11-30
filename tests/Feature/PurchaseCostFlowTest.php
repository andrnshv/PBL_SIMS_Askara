<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PurchaseCostFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Blade::component('header.notification-dropdown', \App\View\Components\header\NotificationDropdown::class);
    }

    private function user(string $role = 'staff_gudang'): User
    {
        $u = new User();
        $u->forceFill([
            'name'      => ucfirst($role),
            'email'     => uniqid($role . '_') . '@test.local',
            'password'  => 'secret-pass',
            'role'      => $role,
            'is_active' => true,
        ])->save();

        return $u;
    }

    private function variant(int $stock = 0, float $cost = 0): ProductVariant
    {
        $owner = User::query()->first() ?? $this->user();
        $product = Product::create(['name' => 'Kawat Las', 'status' => 'active', 'created_by' => $owner->id]);

        $v = ProductVariant::create([
            'product_id' => $product->id, 'sku' => 'SKU-' . uniqid(), 'name' => 'DENKI',
            'unit' => 'roll', 'selling_price' => 100000, 'current_stock' => $stock, 'reorder_point' => 0, 'status' => 'active',
        ]);
        DB::table('product_variants')->where('id', $v->id)->update(['cost_price' => $cost]);

        return $v->fresh();
    }

    /** PO berstatus dipesan dengan satu varian. Mengembalikan id PO. */
    private function po(ProductVariant $v, int $qty, float $unitCost): int
    {
        $supplierId = DB::table('suppliers')->insertGetId([
            'name' => 'PT Sumber ' . uniqid(), 'is_active' => true, 'created_at' => now(), 'updated_at' => now(),
        ]);

        $poId = DB::table('purchase_orders')->insertGetId([
            'po_number' => 'PO-' . uniqid(), 'supplier_id' => $supplierId, 'order_date' => now()->toDateString(),
            'status' => 'ordered', 'created_by' => User::query()->first()->id,
            'created_at' => now(), 'updated_at' => now(),
        ]);

        DB::table('purchase_order_items')->insert([
            'purchase_order_id' => $poId, 'variant_id' => $v->id, 'qty_ordered' => $qty, 'unit_cost' => $unitCost,
        ]);

        return $poId;
    }

    private function receive(User $user, ProductVariant $v, int $qty, ?int $poId = null)
    {
        return $this->actingAs($user)->post(route('stock.store'), [
            'received_at' => now()->toDateString(),
            'purchase_order_id' => $poId,
            'items' => [['variant_id' => $v->id, 'qty' => $qty]],
        ]);
    }

    private function cost(ProductVariant $v): float
    {
        return (float) DB::table('product_variants')->where('id', $v->id)->value('cost_price');
    }

    public function test_penerimaan_dari_po_menyimpan_harga_beli_dan_menjadi_harga_pokok(): void
    {
        $user = $this->user();
        $v = $this->variant(0, 0);
        $po = $this->po($v, 10, 5000);

        $this->receive($user, $v, 4, $po)->assertSessionHasNoErrors();

        $this->assertSame(5000.0, $this->cost($v));
        $this->assertSame(5000.0, (float) DB::table('stock_receipt_items')->value('unit_cost'));
        $this->assertSame(4, (int) DB::table('product_variants')->where('id', $v->id)->value('current_stock'));
    }

    public function test_harga_pokok_dihitung_rata_rata_tertimbang(): void
    {
        $user = $this->user();
        $v = $this->variant(10, 4000);
        $po = $this->po($v, 10, 6000);

        $this->receive($user, $v, 10, $po)->assertSessionHasNoErrors();

        // (10 x 4000 + 10 x 6000) / 20 = 5000
        $this->assertSame(5000.0, $this->cost($v));
    }

    public function test_rata_rata_tertimbang_dengan_jumlah_berbeda(): void
    {
        $user = $this->user();
        $v = $this->variant(2, 10000);
        $po = $this->po($v, 4, 12000);

        $this->receive($user, $v, 4, $po);

        // (2 x 10000 + 4 x 12000) / 6 = 11333.33
        $this->assertSame(11333.33, $this->cost($v));
    }

    public function test_stok_nol_memakai_harga_beli_baru_sebagai_harga_pokok(): void
    {
        $user = $this->user();
        $v = $this->variant(0, 9999);
        $po = $this->po($v, 5, 3000);

        $this->receive($user, $v, 5, $po);

        $this->assertSame(3000.0, $this->cost($v));
    }

    public function test_harga_beli_po_nol_tidak_mengubah_harga_pokok(): void
    {
        $user = $this->user();
        $v = $this->variant(10, 4000);
        $po = $this->po($v, 5, 0);

        $this->receive($user, $v, 5, $po);

        $this->assertSame(4000.0, $this->cost($v));
    }

    public function test_penerimaan_tanpa_po_tidak_mengubah_harga_pokok(): void
    {
        $user = $this->user();
        $v = $this->variant(3, 7000);

        $this->receive($user, $v, 2)->assertSessionHasNoErrors();

        $this->assertSame(7000.0, $this->cost($v));
        $this->assertSame(7000.0, (float) DB::table('stock_receipt_items')->value('unit_cost'));
    }

    public function test_harga_di_penerimaan_tidak_berubah_walau_harga_po_diubah_kemudian(): void
    {
        $user = $this->user();
        $v = $this->variant(0, 0);
        $po = $this->po($v, 10, 5000);

        $this->receive($user, $v, 4, $po);
        DB::table('purchase_order_items')->where('purchase_order_id', $po)->update(['unit_cost' => 9000]);

        $this->assertSame(5000.0, (float) DB::table('stock_receipt_items')->value('unit_cost'));
    }

    public function test_detail_penerimaan_menampilkan_harga_beli_dan_total(): void
    {
        $user = $this->user();
        $v = $this->variant(0, 0);
        $po = $this->po($v, 10, 12500);

        $this->receive($user, $v, 4, $po);
        $receiptId = DB::table('stock_receipts')->value('id');

        $this->actingAs($user)
            ->get(route('stock.receipts.show', $receiptId))
            ->assertOk()
            ->assertSee('Harga beli')
            ->assertSee('Rp 12.500')
            ->assertSee('Rp 50.000');
    }

    public function test_daftar_stok_menampilkan_harga_pokok_dan_nilai_persediaan(): void
    {
        $user = $this->user();
        $this->variant(4, 12500);

        $this->actingAs($user)
            ->get(route('stock.index'))
            ->assertOk()
            ->assertSee('Harga Pokok')
            ->assertSee('Nilai Persediaan')
            ->assertSee('Rp 12.500')
            ->assertSee('Rp 50.000');
    }
}
