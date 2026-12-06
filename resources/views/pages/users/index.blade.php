@extends('layouts.app')

@section('title', $title)

@section('content')
<div class="flex h-full flex-col">

    {{-- Header --}}
    <header class="border-b border-slate-200 bg-white px-8 py-5">
        <div class="flex flex-wrap items-start justify-between gap-4">
            <div>
                <x-ui.breadcrumb :items="[
                    ['label' => 'Dashboard', 'url' => route('dashboard')],
                    ['label' => 'Akun'],
                    ['label' => $title],
                ]" />

                <h1 class="mt-2 text-3xl font-extrabold text-[#0A1E45]">
                    {{ $title }}
                </h1>

                <p class="mt-1 text-xs text-slate-500">
                    Kelola akun pengguna: ubah data dan peran, nonaktifkan, atau aktifkan kembali.
                </p>
            </div>

            <a
                href="{{ route('signup') }}"
                class="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#4C8DF6] px-5 text-xs font-semibold text-white transition hover:bg-blue-600"
            >
                + Tambah Akun
            </a>
        </div>
    </header>

    <main class="flex-1 overflow-y-auto bg-[#EEF2FB] px-8 py-6">

        @if (session('success'))
            <div class="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {{ session('success') }}
            </div>
        @endif

        @if (session('error'))
            <div class="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {{ session('error') }}
            </div>
        @endif

        {{-- Ringkasan --}}
        <div class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div class="rounded-xl border border-slate-200 bg-white px-5 py-4">
                <p class="text-xs text-slate-500">Total akun</p>
                <p class="mt-1 text-2xl font-extrabold text-[#0A1E45]">{{ number_format($stats['total'], 0, ',', '.') }}</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white px-5 py-4">
                <p class="text-xs text-slate-500">Aktif</p>
                <p class="mt-1 text-2xl font-extrabold text-green-600">{{ number_format($stats['active'], 0, ',', '.') }}</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white px-5 py-4">
                <p class="text-xs text-slate-500">Nonaktif</p>
                <p class="mt-1 text-2xl font-extrabold text-slate-500">{{ number_format($stats['inactive'], 0, ',', '.') }}</p>
            </div>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white shadow-sm">

            {{-- Filter --}}
            <form method="GET" action="{{ route('users.index') }}" class="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4">
                <input
                    type="text"
                    name="q"
                    value="{{ $search }}"
                    maxlength="100"
                    placeholder="Cari nama atau email..."
                    class="h-10 w-full max-w-xs rounded-md border border-slate-200 px-3 text-xs outline-none focus:border-[#4C8DF6]"
                >

                <select name="status" class="h-10 rounded-md border border-slate-200 bg-white px-3 text-xs">
                    <option value="all" @selected($status === 'all')>Semua status</option>
                    <option value="active" @selected($status === 'active')>Aktif</option>
                    <option value="inactive" @selected($status === 'inactive')>Nonaktif</option>
                </select>

                <button type="submit" class="h-10 rounded-md border border-slate-200 bg-white px-4 text-xs font-semibold text-[#4C8DF6] hover:bg-slate-50">
                    Terapkan
                </button>
            </form>

            <div class="overflow-x-auto">
                <table class="w-full min-w-[760px] text-left text-sm">
                    <thead>
                        <tr class="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                            <th class="px-5 py-3">Nama</th>
                            <th class="px-5 py-3">Email</th>
                            <th class="px-5 py-3">Peran</th>
                            <th class="px-5 py-3">Status</th>
                            <th class="px-5 py-3">Login terakhir</th>
                            <th class="px-5 py-3">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse ($users as $account)
                            <tr class="border-b border-slate-100 hover:bg-slate-50/70">
                                <td class="px-5 py-4 font-semibold text-[#0A1E45]">{{ $account->name }}</td>
                                <td class="px-5 py-4 text-slate-600">{{ $account->email }}</td>
                                <td class="px-5 py-4 text-slate-600">{{ $account->roleLabel() }}</td>
                                <td class="px-5 py-4">
                                    @if ($account->is_active)
                                        <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-green-600">
                                            <span class="h-2 w-2 rounded-full bg-green-500"></span>
                                            Aktif
                                        </span>
                                    @else
                                        <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                                            <span class="h-2 w-2 rounded-full bg-slate-400"></span>
                                            Nonaktif
                                        </span>
                                    @endif
                                </td>
                                <td class="px-5 py-4 text-xs text-slate-500">
                                    {{ $account->last_login_at ? $account->last_login_at->format('d/m/Y H:i') : '-' }}
                                </td>
                                <td class="px-5 py-4">
                                    <div class="flex items-center gap-3">
                                        <a
                                            href="{{ route('users.edit', $account->id) }}"
                                            class="text-xs font-semibold text-[#4C8DF6] hover:underline"
                                        >
                                            Ubah
                                        </a>

                                        @if ($account->is_active)
                                            <form
                                                method="POST"
                                                action="{{ route('users.deactivate', $account->id) }}"
                                                onsubmit="return confirm('Nonaktifkan akun ini? Pengguna tidak dapat login sampai akun diaktifkan kembali.')"
                                            >
                                                @csrf
                                                <button type="submit" class="text-xs font-semibold text-red-500 hover:underline">
                                                    Nonaktifkan
                                                </button>
                                            </form>
                                        @else
                                            <form
                                                method="POST"
                                                action="{{ route('users.activate', $account->id) }}"
                                                onsubmit="return confirm('Aktifkan kembali akun ini?')"
                                            >
                                                @csrf
                                                <button type="submit" class="text-xs font-semibold text-green-600 hover:underline">
                                                    Aktifkan
                                                </button>
                                            </form>
                                        @endif
                                    </div>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="6" class="px-5 py-14 text-center text-sm text-slate-400">
                                    Tidak ada akun yang cocok dengan pencarian.
                                </td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>

            @if ($users->hasPages())
                <div class="border-t border-slate-100 px-5 py-4 text-sm">
                    {{ $users->links() }}
                </div>
            @endif
        </div>
    </main>
</div>
@endsection
