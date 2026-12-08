<?php

namespace Tests\Feature;

use App\Helpers\MenuHelper;
use App\Models\User;
use App\View\Components\header\NotificationDropdown;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuditFixesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Blade::component('header.notification-dropdown', NotificationDropdown::class);
    }

    private function createUser(string $role, ?string $email = null, string $password = 'secret-pass'): User
    {
        $user = new User;
        $user->forceFill([
            'name' => ucfirst($role),
            'email' => $email ?? uniqid($role.'_').'@test.local',
            'password' => Hash::make($password),
            'role' => $role,
            'is_active' => true,
        ])->save();

        return $user;
    }

    private function createProductAndVariant(string $sku, int $stock = 10, string $unit = 'pcs'): array
    {
        $admin = $this->createUser(User::ROLE_ADMIN);
        $now = now();

        $productId = DB::table('products')->insertGetId([
            'name' => 'Produk '.$sku,
            'category' => 'Umum',
            'status' => 'active',
            'created_by' => $admin->id,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $variantId = DB::table('product_variants')->insertGetId([
            'product_id' => $productId,
            'sku' => $sku,
            'name' => 'Varian '.$sku,
            'unit' => $unit,
            'selling_price' => 10000,
            'cost_price' => 5000,
            'current_stock' => $stock,
            'reorder_point' => 2,
            'status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        return [$admin, $productId, $variantId];
    }

    public function test_register_menormalkan_email_dan_menolak_duplikat_beda_kapitalisasi(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN);
        $this->createUser(User::ROLE_GUDANG, 'SudahAda@Test.Local');

        $this->actingAs($admin)
            ->post(route('signup.store'), [
                'name' => 'Baru',
                'email' => '  Baru.User@Test.Local ',
                'role' => User::ROLE_GUDANG,
                'password' => 'password123',
                'password_confirmation' => 'password123',
            ])
            ->assertRedirect(route('signup'))
            ->assertSessionHas('success');

        $this->assertDatabaseHas('users', [
            'email' => 'baru.user@test.local',
        ]);

        $this->actingAs($admin)
            ->post(route('signup.store'), [
                'name' => 'Duplikat',
                'email' => 'sudahada@test.local',
                'role' => User::ROLE_GUDANG,
                'password' => 'password123',
                'password_confirmation' => 'password123',
            ])
            ->assertSessionHasErrors(['email' => 'Email ini sudah terdaftar.']);
    }

    public function test_login_berhasil_meski_kapitalisasi_email_berbeda(): void
    {
        $user = $this->createUser(User::ROLE_PENJUALAN, 'MixedCase@Test.Local', 'password123');

        $this->post(route('signin.store'), [
            'email' => '  mixedcase@test.local ',
            'password' => 'password123',
        ])->assertRedirect(route('dashboard'));

        $this->assertAuthenticatedAs($user);
    }

    public function test_update_profil_menormalkan_email_dan_menolak_duplikat_beda_kapitalisasi(): void
    {
        $this->createUser(User::ROLE_GUDANG, 'PemilikLain@Test.Local');
        $user = $this->createUser(User::ROLE_PENJUALAN, 'awal@test.local');

        $this->actingAs($user)
            ->put(route('profile.update'), [
                'name' => 'Nama Baru',
                'email' => 'pemiliklain@test.local',
            ])
            ->assertSessionHasErrors(['email' => 'Email ini sudah terdaftar.']);

        $this->actingAs($user)
            ->put(route('profile.update'), [
                'name' => 'Nama Baru',
                'email' => '  Profil.Baru@Test.Local ',
            ])
            ->assertRedirect(route('profile'))
            ->assertSessionHas('success');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'email' => 'profil.baru@test.local',
        ]);
    }

    public function test_merge_menolak_overflow_stok_sebelum_mencatat_log_atau_movement(): void
    {
        [$admin, $productId, $targetId] = $this->createProductAndVariant('MRG-OVF-T', 2147483640);
        $now = now();

        $sourceId = DB::table('product_variants')->insertGetId([
            'product_id' => $productId,
            'sku' => 'MRG-OVF-S',
            'name' => 'Varian Sumber',
            'unit' => 'pcs',
            'selling_price' => 10000,
            'cost_price' => 5000,
            'current_stock' => 20,
            'reorder_point' => 2,
            'status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $this->actingAs($admin)
            ->post(route('products.variants.merge.store', $productId), [
                'target_variant_id' => $targetId,
                'source_ids' => [$sourceId],
                'reason' => 'Uji overflow',
            ])
            ->assertSessionHasErrors(['source_ids' => 'Total stok gabungan melebihi batas maksimum sistem.']);

        $this->assertSame(0, DB::table('product_merge_logs')->count());
        $this->assertSame(0, DB::table('stock_movements')->count());
    }

    public function test_merge_berantai_memperbarui_pointer_lama_dan_tercatat_di_top_products_dashboard(): void
    {
        [$admin, $productId, $variantA] = $this->createProductAndVariant('MRG-CHAIN-A', 5);
        $now = now();

        $variantB = DB::table('product_variants')->insertGetId([
            'product_id' => $productId,
            'sku' => 'MRG-CHAIN-B',
            'name' => 'Varian B',
            'unit' => 'pcs',
            'selling_price' => 10000,
            'cost_price' => 5000,
            'current_stock' => 5,
            'reorder_point' => 2,
            'status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $variantC = DB::table('product_variants')->insertGetId([
            'product_id' => $productId,
            'sku' => 'MRG-CHAIN-C',
            'name' => 'Varian C',
            'unit' => 'pcs',
            'selling_price' => 10000,
            'cost_price' => 5000,
            'current_stock' => 5,
            'reorder_point' => 2,
            'status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        // Catat penjualan pada varian A sebelum digabung.
        $saleId = DB::table('sales')->insertGetId([
            'invoice_no' => 'INV-CHAIN-001',
            'sale_date' => $now,
            'status' => 'completed',
            'subtotal_amount' => 30000,
            'total_amount' => 30000,
            'amount_paid' => 30000,
            'change_amount' => 0,
            'created_by' => $admin->id,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('sale_items')->insert([
            'sale_id' => $saleId,
            'variant_id' => $variantA,
            'quantity' => 3,
            'unit_price' => 10000,
            'subtotal' => 30000,
        ]);

        // Merge A -> B, lalu B -> C.
        $this->actingAs($admin)
            ->post(route('products.variants.merge.store', $productId), [
                'target_variant_id' => $variantB,
                'source_ids' => [$variantA],
            ])
            ->assertRedirect(route('products.show', $productId));

        $this->actingAs($admin)
            ->post(route('products.variants.merge.store', $productId), [
                'target_variant_id' => $variantC,
                'source_ids' => [$variantB],
            ])
            ->assertRedirect(route('products.show', $productId));

        $this->assertDatabaseHas('product_variants', [
            'id' => $variantA,
            'status' => 'merged',
            'merged_into_variant_id' => $variantC,
        ]);

        $response = $this->actingAs($admin)->get(route('dashboard'));
        $response->assertOk();
        $topProducts = $response->viewData('topProducts');
        $this->assertCount(1, $topProducts);
        $this->assertSame($productId, (int) $topProducts->first()->id);
        $this->assertEquals(30000, (float) $topProducts->first()->revenue);
    }

    public function test_menu_helper_menandai_users_aktif_pada_halaman_edit(): void
    {
        $request = Request::create('/users/42/edit', 'GET');
        $this->app->instance('request', $request);

        $this->assertTrue(MenuHelper::isActive('/users'));
    }

    public function test_locale_id_didukung_dan_mengatur_session(): void
    {
        $user = $this->createUser(User::ROLE_ADMIN);

        $this->actingAs($user)
            ->from(route('dashboard'))
            ->get(route('locale.switch', 'id'))
            ->assertRedirect(route('dashboard'))
            ->assertSessionHas('locale', 'id')
            ->assertSessionHas('dir', 'ltr');
    }

    public function test_filter_tanggal_dengan_start_kosong_dan_end_terisi_tidak_ditolak(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN);
        $today = now()->toDateString();

        $this->actingAs($admin)->get(route('stock.history', ['start' => '', 'end' => $today]))->assertOk();
        $this->actingAs($admin)->get(route('stock.opname', ['start' => '', 'end' => $today]))->assertOk();
        $this->actingAs($admin)->get(route('goods-receipts.index', ['start' => '', 'end' => $today]))->assertOk();
        $this->actingAs($admin)->get(route('dashboard', ['start' => '', 'end' => $today]))->assertOk();
    }
}
