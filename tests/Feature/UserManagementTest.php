<?php

namespace Tests\Feature;

use App\Models\User;
use App\View\Components\header\NotificationDropdown;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Blade;
use Tests\TestCase;

/**
 * FIX-01 (TMN-01, FR-02): manajemen akun oleh Admin.
 */
class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Blade::component('header.notification-dropdown', NotificationDropdown::class);
    }

    private function user(string $role, bool $active = true, ?string $email = null): User
    {
        $user = new User;
        $user->forceFill([
            'name' => ucfirst($role),
            'email' => $email ?? uniqid($role.'_').'@test.local',
            'password' => 'secret-pass',
            'role' => $role,
            'is_active' => $active,
        ])->save();

        return $user;
    }

    public function test_admin_melihat_daftar_akun_beserta_peran_dan_status(): void
    {
        $this->user('staff_gudang', true, 'gudang@test.local');
        $this->user('staff_penjualan', false, 'nonaktif@test.local');

        $this->actingAs($this->user('admin'))
            ->get(route('users.index'))
            ->assertOk()
            ->assertSee('gudang@test.local')
            ->assertSee('nonaktif@test.local')
            ->assertSee('Staff Gudang')
            ->assertSee('Nonaktif');
    }

    public function test_selain_admin_tidak_dapat_mengakses_manajemen_akun(): void
    {
        $target = $this->user('staff_gudang');

        foreach (['staff_gudang', 'staff_penjualan', 'staff_pembelian'] as $role) {
            $actor = $this->user($role);

            $this->actingAs($actor)->get(route('users.index'))->assertForbidden();
            $this->actingAs($actor)->get(route('users.edit', $target->id))->assertForbidden();
            $this->actingAs($actor)->put(route('users.update', $target->id), [
                'name' => 'Diubah', 'email' => 'diubah@test.local', 'role' => 'admin',
            ])->assertForbidden();
            $this->actingAs($actor)->post(route('users.deactivate', $target->id))->assertForbidden();
        }

        $this->assertDatabaseHas('users', ['id' => $target->id, 'role' => 'staff_gudang', 'is_active' => true]);
    }

    public function test_admin_mengubah_nama_email_dan_peran_lalu_hak_akses_ikut_berubah(): void
    {
        $account = $this->user('staff_penjualan');

        $this->actingAs($this->user('admin'))
            ->put(route('users.update', $account->id), [
                'name' => 'Akun Diubah',
                'email' => 'Akun.Diubah@Test.Local',
                'role' => 'staff_gudang',
            ])
            ->assertRedirect(route('users.index'))
            ->assertSessionHas('success');

        $this->assertDatabaseHas('users', [
            'id' => $account->id,
            'name' => 'Akun Diubah',
            'email' => 'akun.diubah@test.local',
            'role' => 'staff_gudang',
        ]);

        $account->refresh();
        $this->actingAs($account)->get(route('sales.index'))->assertForbidden();
        $this->actingAs($account)->get(route('stock.opname.create'))->assertOk();
    }

    public function test_email_milik_akun_lain_ditolak(): void
    {
        $this->user('staff_gudang', true, 'sudah@test.local');
        $account = $this->user('staff_penjualan');

        $this->actingAs($this->user('admin'))
            ->put(route('users.update', $account->id), [
                'name' => 'X', 'email' => 'sudah@test.local', 'role' => 'staff_penjualan',
            ])
            ->assertSessionHasErrors(['email' => 'Email ini sudah terdaftar.']);

        $this->assertDatabaseMissing('users', ['id' => $account->id, 'email' => 'sudah@test.local']);
    }

    public function test_peran_di_luar_daftar_ditolak(): void
    {
        $account = $this->user('staff_penjualan');

        $this->actingAs($this->user('admin'))
            ->put(route('users.update', $account->id), [
                'name' => 'X', 'email' => 'x@test.local', 'role' => 'superadmin',
            ])
            ->assertSessionHasErrors(['role' => 'Role tidak valid.']);

        $this->assertDatabaseHas('users', ['id' => $account->id, 'role' => 'staff_penjualan']);
    }

    public function test_akun_yang_dinonaktifkan_tidak_dapat_login_dan_sesinya_berakhir(): void
    {
        $account = $this->user('staff_gudang');

        $this->actingAs($this->user('admin'))
            ->post(route('users.deactivate', $account->id))
            ->assertRedirect(route('users.index'))
            ->assertSessionHas('success');

        $this->assertDatabaseHas('users', ['id' => $account->id, 'is_active' => false]);

        $this->actingAs($account->refresh())
            ->get(route('stock.index'))
            ->assertRedirect(route('signin'));

        $this->assertGuest();
    }

    public function test_akun_nonaktif_dapat_diaktifkan_kembali(): void
    {
        $account = $this->user('staff_gudang', false);

        $this->actingAs($this->user('admin'))
            ->post(route('users.activate', $account->id))
            ->assertRedirect(route('users.index'))
            ->assertSessionHas('success');

        $this->assertDatabaseHas('users', ['id' => $account->id, 'is_active' => true]);
    }

    public function test_menonaktifkan_akun_yang_sudah_nonaktif_ditolak(): void
    {
        $account = $this->user('staff_gudang', false);

        $this->actingAs($this->user('admin'))
            ->post(route('users.deactivate', $account->id))
            ->assertSessionHas('error');
    }
}
