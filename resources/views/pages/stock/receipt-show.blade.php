@extends('layouts.app')

@section('title', 'Detail Penerimaan Barang')

@section('content')
@php
    $canPo = auth()->user()?->hasRole('staff_pembelian');
    $crumbs = [['label' => 'Dashboard', 'url' => route('dashboard')]];
    if ($canPo) {
        $crumbs[] = ['label' => 'Pembelian', 'url' => route('purchase-orders.index')];
    } else {
        $crumbs[] = ['label' => 'Stok', 'url' => route('stock.index')];
    }
    $crumbs[] = ['label' => 'Penerimaan Barang', 'url' => route('goods-receipts.index')];
    $crumbs[] = ['label' => $receipt->receipt_no];
@endphp
<div class="min-h-full bg-[#EEF2FB]" x-data="{ voidOpen: {{ $errors->has('void_reason') ? 'true' : 'false' }} }">
    <header class="border-b border-slate-200 bg-white px-8 py-5">

        <x-ui.breadcrumb :items="$crumbs" />

        <div class="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 class="text-3xl font-extrabold text-[#0A1E45]">
                {{ $receipt->receipt_no }}
            </h1>

            <div class="flex flex-wrap items-center gap-2">
                @if ($receipt->status === 'posted')
                    <button type="button" @click="voidOpen = true"
                            class="rounded-md border border-red-200 bg-white px-5 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-50">
                        Batalkan penerimaan
                    </button>
                @endif
                <a href="{{ route('stock.receipts.export.pdf', $receipt->id) }}"
                class="rounded-md bg-[#0A1E45] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#163663]">
                    Export PDF
                </a>

                @if ($receipt->purchase_order_id && $canPo)
                    <a href="{{ route('purchase-orders.show', $receipt->purchase_order_id) }}"
                    class="rounded-md border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#0A1E45] hover:bg-slate-50">
                        Lihat PO {{ $receipt->po_number }}
                    </a>
                @endif

                <a href="{{ route('stock.index') }}"
                class="rounded-md bg-[#4C8DF6] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3b7ae0]">
                    Ke Daftar Stok
                </a>
            </div>
        </div>
    </header>

    <main class="space-y-4 px-8 py-6">
        @if (session('success'))
            <div class="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-xs text-green-700">
                {{ session('success') }}
            </div>
        @endif

        
        @if (session('error'))
            <div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                {{ session('error') }}
            </div>
        @endif

        @if ($receipt->status === 'voided')
            <div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                <p class="font-semibold">Penerimaan ini DIBATALKAN</p>
                <p class="mt-1">
                    Pada {{ \Carbon\Carbon::parse($receipt->voided_at)->format('d/m/Y H:i') }}
                    @if (!empty($receipt->voided_by_name))
                        oleh {{ $receipt->voided_by_name }}
                    @endif
                    . Alasan: {{ $receipt->void_reason }}
                </p>
            </div>
        @endif

        <section class="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-6 text-xs md:grid-cols-6">
            <div>
                <p class="text-[11px] text-slate-500">Tanggal terima</p>
                <p class="mt-1 font-semibold text-[#0A1E45]">
                    {{ \Carbon\Carbon::parse($receipt->receipt_date)->format('d M Y') }}
                </p>
            </div>
            <div>
                <p class="text-[11px] text-slate-500">Gudang</p>
                <p class="mt-1 font-semibold text-[#0A1E45]">{{ $warehouse }}</p>
            </div>
            <div>
                <p class="text-[11px] text-slate-500">Supplier</p>
                <p class="mt-1 font-semibold text-[#0A1E45]">{{ $receipt->supplier ?: '-' }}</p>
            </div>
            <div>
                {{-- Nomor PO tampil untuk semua peran; tautan ke PO hanya untuk peran yang berhak (tombol di header). --}}
                <p class="text-[11px] text-slate-500">Nomor PO</p>
                <p class="mt-1 font-semibold text-[#0A1E45]">{{ $receipt->po_number ?: 'Tanpa PO' }}</p>
            </div>
            <div>
                <p class="text-[11px] text-slate-500">Surat jalan</p>
                <p class="mt-1 font-semibold text-[#0A1E45]">{{ $receipt->delivery_ref ?: '-' }}</p>
            </div>
            <div>
                <p class="text-[11px] text-slate-500">Petugas</p>
                <p class="mt-1 font-semibold text-[#0A1E45]">{{ $receipt->officer }}</p>
            </div>
            <div class="col-span-full">
                <p class="text-[11px] text-slate-500">Catatan</p>
                <p class="mt-1 text-slate-700">{{ $receipt->notes ?: '-' }}</p>
            </div>
        </section>

        <section class="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table class="w-full min-w-[600px] text-left text-xs">
                <thead>
                    <tr class="border-b border-slate-200 bg-slate-50/70 text-[10px] font-semibold text-slate-600">
                        <th class="px-5 py-3">Produk</th>
                        <th class="px-3 py-3">SKU</th>
                        <th class="px-5 py-3">Jumlah diterima</th>
                        <th class="px-3 py-3">Harga beli</th>
                        <th class="px-5 py-3 text-right">Subtotal</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach ($items as $i)
                        <tr class="border-b border-slate-100">
                            <td class="px-5 py-3.5">
                                <p class="font-semibold text-slate-800">{{ $i->product_name }}</p>
                                <p class="mt-0.5 text-slate-500">{{ $i->variant_name }}</p>
                            </td>
                            <td class="px-3 py-3.5 text-[#7C93BD]">{{ $i->sku }}</td>
                            <td class="px-5 py-3.5 font-semibold {{ $receipt->status === 'voided' ? 'text-slate-400 line-through' : 'text-emerald-600' }}">
                                +{{ number_format($i->qty_received, 0, ',', '.') }} {{ $i->unit }}
                            </td>
                            <td class="px-3 py-3.5 text-slate-700">
                                {{ $i->unit_cost > 0 ? 'Rp ' . number_format($i->unit_cost, 0, ',', '.') : '-' }}
                            </td>
                            <td class="px-5 py-3.5 text-right font-semibold text-[#0A1E45]">
                                {{ $i->unit_cost > 0 ? 'Rp ' . number_format($i->qty_received * $i->unit_cost, 0, ',', '.') : '-' }}
                            </td>
                        </tr>
                    @endforeach
                </tbody>
                <tfoot>
                    <tr class="bg-slate-50/70 text-xs font-semibold text-[#0A1E45]">
                        <td colspan="4" class="px-5 py-3 text-right">Total nilai penerimaan</td>
                        <td class="px-5 py-3 text-right">
                            Rp {{ number_format($items->sum(fn ($i) => $i->qty_received * $i->unit_cost), 0, ',', '.') }}
                        </td>
                    </tr>
                </tfoot>
            </table>
        </section>
    </main>

    
    {{-- MODAL BATALKAN PENERIMAAN --}}
    <div x-show="voidOpen" x-cloak
         @keydown.escape.window="voidOpen = false"
         class="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/40 p-4">
        <form method="POST" action="{{ route('stock.receipts.void', $receipt->id) }}"
              @click.outside="voidOpen = false"
              class="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            @csrf

            <h3 class="text-sm font-bold text-[#0A1E45]">Batalkan {{ $receipt->receipt_no }}?</h3>
            <p class="mt-2 text-xs text-slate-500">
                Stok akan dikurangi sebesar jumlah yang diterima, dan jumlah diterima di PO ikut dikembalikan.
                Tindakan ini tidak dapat diurungkan.
            </p>

            <label for="void_reason" class="mt-4 block text-[11px] text-slate-500">Alasan pembatalan *</label>
            <textarea id="void_reason" name="void_reason" rows="3" required maxlength="500"
                      class="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#4C8DF6]"
                      placeholder="Contoh: salah input jumlah / salah varian">{{ old('void_reason') }}</textarea>

            @error('void_reason')
                <p class="mt-1 text-[11px] text-red-600">{{ $message }}</p>
            @enderror

            <div class="mt-5 flex justify-end gap-2">
                <button type="button" @click="voidOpen = false"
                        class="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0A1E45]">
                    Tutup
                </button>
                <button type="submit"
                        class="rounded-md bg-red-500 px-4 py-2 text-xs font-semibold text-white hover:bg-red-600">
                    Ya, batalkan
                </button>
            </div>
        </form>
    </div>

</div>
@endsection
