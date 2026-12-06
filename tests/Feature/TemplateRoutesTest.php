<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * FIX-03 (TMN-06): halaman bawaan template tidak boleh lagi dapat diakses.
 */
class TemplateRoutesTest extends TestCase
{
    use RefreshDatabase;

    public function test_halaman_bawaan_template_tidak_tersedia_untuk_pengguna_login(): void
    {
        $admin = new User;
        $admin->forceFill([
            'name' => 'Admin',
            'email' => 'admin@test.local',
            'password' => 'secret-pass',
            'role' => User::ROLE_ADMIN,
            'is_active' => true,
        ])->save();

        $paths = ['/calendar', '/form-elements', '/basic-tables', '/blank', '/error-404', '/line-chart',
            '/bar-chart', '/alerts', '/avatars', '/badge', '/buttons', '/image', '/videos'];

        foreach ($paths as $path) {
            $this->actingAs($admin)->get($path)->assertNotFound();
        }
    }
}
