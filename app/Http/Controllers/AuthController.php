<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->merge([
            'email' => trim((string) $request->input('email')),
        ]);

        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $throttleKey = mb_strtolower((string) $credentials['email']).'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return back()
                ->withErrors(['email' => "Terlalu banyak percobaan login. Coba lagi dalam {$seconds} detik."])
                ->onlyInput('email');
        }

        $remember = $request->boolean('remember');
        $authenticated = Auth::attempt($credentials + ['is_active' => true], $remember);

        if (! $authenticated) {
            $matchedEmail = User::query()
                ->whereRaw('LOWER(email) = ?', [mb_strtolower((string) $credentials['email'])])
                ->value('email');

            if ($matchedEmail !== null && $matchedEmail !== $credentials['email']) {
                $authenticated = Auth::attempt([
                    'email' => $matchedEmail,
                    'password' => $credentials['password'],
                    'is_active' => true,
                ], $remember);
            }
        }

        if ($authenticated) {
            RateLimiter::clear($throttleKey);
            $request->session()->regenerate();

            $request->user()
                ->forceFill(['last_login_at' => now()])
                ->saveQuietly();

            return redirect()->intended(route('dashboard'))
                ->with('success', 'Berhasil login.');
        }

        RateLimiter::hit($throttleKey, 60);

        return back()
            ->withErrors(['email' => 'Email atau password salah, atau akun tidak aktif.'])
            ->onlyInput('email');
    }

    // Hanya admin (dijaga di routes/web.php)
    public function register(Request $request)
    {
        $request->merge([
            'email' => mb_strtolower(trim((string) $request->input('email'))),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (User::query()->whereRaw('LOWER(email) = ?', [mb_strtolower((string) $value)])->exists()) {
                        $fail('Email ini sudah terdaftar.');
                    }
                },
            ],
            'role' => ['required', Rule::in(array_keys(User::ROLES))],
            'password' => ['required', 'confirmed', Password::min(8)],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'email.required' => 'Email wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'email.unique' => 'Email ini sudah terdaftar.',
            'role.required' => 'Role wajib dipilih.',
            'role.in' => 'Role tidak valid.',
            'password.required' => 'Password wajib diisi.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
            'password.min' => 'Password minimal 8 karakter.',
        ]);

        $user = new User;
        $user->name = $validated['name'];
        $user->email = $validated['email'];
        $user->password = Hash::make($validated['password']);
        $user->role = $validated['role'];
        $user->is_active = true;
        $user->save();

        return redirect()->route('signup')
            ->with('success', 'Akun "'.$user->name.'" berhasil dibuat.');
    }

    public function logout(Request $request)
    {
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('signin');
    }
}
