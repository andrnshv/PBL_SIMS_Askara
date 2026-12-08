<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\SqlHelper;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

/**
 * Manajemen akun pengguna oleh Admin (FR-02): daftar, ubah, nonaktifkan, aktifkan kembali.
 * Penambahan akun tetap melalui /signup (AuthController::register).
 * Akun nonaktif otomatis dikeluarkan oleh RoleMiddleware pada permintaan berikutnya.
 */
class UserController extends Controller
{
    public function index(Request $request): View
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:all,active,inactive'],
        ]);

        $search = trim($validated['q'] ?? '');
        $status = $validated['status'] ?? 'all';

        $query = User::query();

        if ($search !== '') {
            $like = SqlHelper::likeOperator();
            $pattern = SqlHelper::likePattern($search);

            $query->where(function ($q) use ($like, $pattern) {
                $q->where('name', $like, $pattern)
                    ->orWhere('email', $like, $pattern);
            });
        }

        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        $users = $query
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(25)
            ->withQueryString();

        return view('pages.users.index', [
            'title' => 'Daftar Akun',
            'users' => $users,
            'search' => $search,
            'status' => $status,
            'stats' => [
                'total' => User::query()->count(),
                'active' => User::query()->where('is_active', true)->count(),
                'inactive' => User::query()->where('is_active', false)->count(),
            ],
        ]);
    }

    public function edit(int $id): View
    {
        return view('pages.users.edit', [
            'title' => 'Ubah Akun',
            'account' => User::query()->findOrFail($id),
        ]);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $account = User::query()->findOrFail($id);

        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($account->id),
                function (string $attribute, mixed $value, \Closure $fail) use ($account): void {
                    $exists = User::query()
                        ->where('id', '!=', $account->id)
                        ->whereRaw('LOWER(email) = ?', [mb_strtolower((string) $value)])
                        ->exists();

                    if ($exists) {
                        $fail('Email ini sudah terdaftar.');
                    }
                },
            ],
            'role' => ['required', Rule::in(array_keys(User::ROLES))],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'email.required' => 'Email wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'email.unique' => 'Email ini sudah terdaftar.',
            'role.required' => 'Role wajib dipilih.',
            'role.in' => 'Role tidak valid.',
        ]);

        // role tidak fillable (proteksi mass assignment), sehingga diisi secara eksplisit.
        $account->forceFill([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'role' => $validated['role'],
        ])->save();

        return redirect()
            ->route('users.index')
            ->with('success', 'Akun "'.$account->name.'" berhasil diperbarui.');
    }

    public function deactivate(int $id): RedirectResponse
    {
        $account = User::query()->findOrFail($id);

        if (! $account->is_active) {
            return redirect()
                ->route('users.index')
                ->with('error', 'Akun "'.$account->name.'" sudah berstatus nonaktif.');
        }

        $account->forceFill(['is_active' => false])->save();

        return redirect()
            ->route('users.index')
            ->with('success', 'Akun "'.$account->name.'" dinonaktifkan. Akun ini tidak dapat login lagi.');
    }

    public function activate(int $id): RedirectResponse
    {
        $account = User::query()->findOrFail($id);

        if ($account->is_active) {
            return redirect()
                ->route('users.index')
                ->with('error', 'Akun "'.$account->name.'" sudah berstatus aktif.');
        }

        $account->forceFill(['is_active' => true])->save();

        return redirect()
            ->route('users.index')
            ->with('success', 'Akun "'.$account->name.'" diaktifkan kembali.');
    }
}
