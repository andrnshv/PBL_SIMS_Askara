<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Seeder KHUSUS pengujian E2E (Playwright).
 *
 * Hanya boleh berjalan di APP_ENV=e2e dengan koneksi SQLite,
 * agar tidak pernah menyentuh database produksi (Supabase/PostgreSQL).
 *
 * Jalankan: php artisan db:seed --class=E2eSeeder --env=e2e
 */
class E2eSeeder extends Seeder
{
    public const PASSWORD = 'password123';

    public function run(): void
    {
        $this->guardEnvironment();

        $accounts = [
            ['email' => 'admin@test.com',     'name' => 'Admin E2E',           'role' => User::ROLE_ADMIN,     'is_active' => true],
            ['email' => 'gudang@test.com',    'name' => 'Staff Gudang E2E',    'role' => User::ROLE_GUDANG,    'is_active' => true],
            ['email' => 'penjualan@test.com', 'name' => 'Staff Penjualan E2E', 'role' => User::ROLE_PENJUALAN, 'is_active' => true],
            ['email' => 'pembelian@test.com', 'name' => 'Staff Pembelian E2E', 'role' => User::ROLE_PEMBELIAN, 'is_active' => true],
            ['email' => 'nonaktif@test.com',  'name' => 'Akun Nonaktif E2E',  'role' => User::ROLE_GUDANG,    'is_active' => false],
            // Akun khusus test case tertentu (lihat docs/05_Test_Case.md §1.2).
            ['email' => 'ratelimit@test.com', 'name' => 'Akun Rate Limit E2E', 'role' => User::ROLE_GUDANG,    'is_active' => true],
            ['email' => 'korban@test.com',    'name' => 'Akun Korban E2E',     'role' => User::ROLE_GUDANG,    'is_active' => true],
            ['email' => 'profil@test.com',    'name' => 'Akun Profil E2E',     'role' => User::ROLE_PENJUALAN, 'is_active' => true],
            ['email' => 'akun-ubah@test.com', 'name' => 'Akun Ubah E2E',       'role' => User::ROLE_PENJUALAN, 'is_active' => true],
        ];

        foreach ($accounts as $account) {
            // role & is_active tidak fillable (proteksi mass assignment), jadi pakai forceFill.
            User::firstOrNew(['email' => $account['email']])
                ->forceFill([
                    'name'      => $account['name'],
                    'password'  => self::PASSWORD,
                    'role'      => $account['role'],
                    'is_active' => $account['is_active'],
                ])
                ->save();
        }
    }

    private function guardEnvironment(): void
    {
        $env = app()->environment();
        $driver = DB::connection()->getDriverName();

        if ($env !== 'e2e' || $driver !== 'sqlite') {
            throw new RuntimeException(
                "E2eSeeder ditolak: hanya untuk APP_ENV=e2e + SQLite (sekarang env={$env}, driver={$driver})."
            );
        }
    }
}
