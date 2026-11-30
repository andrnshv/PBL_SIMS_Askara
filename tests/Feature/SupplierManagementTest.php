<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SupplierManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Blade::component('header.notification-dropdown', \App\View\Components\header\NotificationDropdown::class);
    }

    private function user(string $role): User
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

    private function supplier(string $name, bool $active = true): int
    {
        return DB::table('suppliers')->insertGetId([
            'name' => $name, 'is_active' => $active, 'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    private function active(int $id): bool
    {
        return (bool) DB::table('suppliers')->where('id', $id)->value('is_active');
    }

    // ---------- BUG-03: aktifkan kembali (TC-18) ----------

    public function test_supplier_nonaktif_dapat_diaktifkan_kembali(): void
    {
        $id = $this->supplier('PT Contoh', false);

        $this->actingAs($this->user('staff_pembelian'))
            ->post(route('suppliers.activate', $id))
            ->assertRedirect(route('suppliers.index'))
            ->assertSessionHas('success');

        $this->assertTrue($this->active($id));
    }

    public function test_daftar_supplier_menampilkan_tombol_aktifkan_untuk_supplier_nonaktif(): void
    {
        $this->supplier('PT Mati', false);

        $this->actingAs($this->user('staff_pembelian'))
            ->get(route('suppliers.index'))
            ->assertOk()
            ->assertSee('Aktifkan');
    }

    public function test_mengaktifkan_supplier_yang_sudah_aktif_ditolak(): void
    {
        $id = $this->supplier('PT Aktif', true);

        $this->actingAs($this->user('staff_pembelian'))
            ->post(route('suppliers.activate', $id))
            ->assertSessionHas('error');
    }

    public function test_aktifkan_supplier_membutuhkan_login_dan_peran_pembelian(): void
    {
        $id = $this->supplier('PT Contoh', false);

        $this->post(route('suppliers.activate', $id))->assertRedirect(route('login'));

        $this->actingAs($this->user('staff_gudang'))
            ->post(route('suppliers.activate', $id))
            ->assertForbidden();

        $this->assertFalse($this->active($id));
    }

    public function test_supplier_nonaktif_yang_diaktifkan_muncul_lagi_di_pilihan_supplier_po(): void
    {
        $id = $this->supplier('PT Kembali', false);
        $user = $this->user('staff_pembelian');

        $this->actingAs($user)->post(route('suppliers.activate', $id));

        $this->assertSame(1, DB::table('suppliers')->where('is_active', true)->where('id', $id)->count());
    }

    // ---------- BUG-04: nama supplier unik (TC-19) ----------

    public function test_nama_supplier_ganda_ditolak_tanpa_membedakan_huruf_besar_kecil(): void
    {
        $user = $this->user('staff_pembelian');
        $this->supplier('PT Contoh');

        $this->actingAs($user)
            ->post(route('suppliers.store'), ['name' => '  pt CONTOH  '])
            ->assertSessionHasErrors('name');

        $this->assertSame(1, DB::table('suppliers')->count());
    }

    public function test_nama_supplier_yang_sama_persis_ditolak(): void
    {
        $user = $this->user('staff_pembelian');

        $this->actingAs($user)->post(route('suppliers.store'), ['name' => 'PT Contoh'])
            ->assertSessionHasNoErrors();
        $this->actingAs($user)->post(route('suppliers.store'), ['name' => 'PT Contoh'])
            ->assertSessionHasErrors('name');

        $this->assertSame(1, DB::table('suppliers')->count());
    }

    public function test_nama_supplier_nonaktif_tetap_dihitung_sebagai_ganda(): void
    {
        $this->supplier('PT Lama', false);

        $this->actingAs($this->user('staff_pembelian'))
            ->post(route('suppliers.store'), ['name' => 'PT Lama'])
            ->assertSessionHasErrors('name');
    }

    public function test_nama_supplier_berbeda_tetap_dapat_disimpan(): void
    {
        $this->supplier('PT Contoh');

        $this->actingAs($this->user('staff_pembelian'))
            ->post(route('suppliers.store'), ['name' => 'PT Contoh Dua'])
            ->assertSessionHasNoErrors();

        $this->assertSame(2, DB::table('suppliers')->count());
    }

    public function test_ubah_supplier_ke_nama_supplier_lain_ditolak(): void
    {
        $this->supplier('PT Satu');
        $dua = $this->supplier('PT Dua');

        $this->actingAs($this->user('staff_pembelian'))
            ->put(route('suppliers.update', $dua), ['name' => 'pt satu'])
            ->assertSessionHasErrors('name');

        $this->assertSame('PT Dua', DB::table('suppliers')->where('id', $dua)->value('name'));
    }

    public function test_ubah_data_supplier_tanpa_mengganti_nama_tetap_berhasil(): void
    {
        $id = $this->supplier('PT Satu');

        $this->actingAs($this->user('staff_pembelian'))
            ->put(route('suppliers.update', $id), ['name' => 'PT Satu', 'phone' => '0812'])
            ->assertSessionHasNoErrors();

        $this->assertSame('0812', DB::table('suppliers')->where('id', $id)->value('phone'));
    }

    public function test_ubah_huruf_besar_kecil_nama_sendiri_diperbolehkan(): void
    {
        $id = $this->supplier('pt satu');

        $this->actingAs($this->user('staff_pembelian'))
            ->put(route('suppliers.update', $id), ['name' => 'PT Satu'])
            ->assertSessionHasNoErrors();

        $this->assertSame('PT Satu', DB::table('suppliers')->where('id', $id)->value('name'));
    }
}
