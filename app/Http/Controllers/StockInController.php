<?php

namespace App\Http\Controllers;

use App\Support\SqlHelper;
use App\Support\StockAlertService;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Stok masuk = dokumen penerimaan barang (stock_receipts + stock_receipt_items).
 * Bisa dari PO (?po=ID) atau penerimaan langsung tanpa PO.
 */
class StockInController extends Controller
{
    /** Daftar dokumen penerimaan (tab "Penerimaan barang" di menu Pembelian). */
    public function index(Request $request)
    {
        $endRules = ['nullable', 'date'];

        if ($request->filled('start')) {
            $endRules[] = 'after_or_equal:start';
        }

        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'start' => ['nullable', 'date'],
            'end' => $endRules,
            'per_page' => ['nullable', 'integer', 'in:10,25,50'],
        ]);

        $q = trim($validated['q'] ?? '');
        $perPage = (int) ($validated['per_page'] ?? 10);

        $query = DB::table('stock_receipts as r')
            ->leftJoin('suppliers as s', 's.id', '=', 'r.supplier_id')
            ->leftJoin('purchase_orders as po', 'po.id', '=', 'r.purchase_order_id')
            ->join('users as u', 'u.id', '=', 'r.received_by')
            ->select([
                'r.id',
                'r.receipt_no',
                'r.receipt_date',
                'r.delivery_ref',
                'r.status',
                's.name as supplier',
                'po.po_number',
                'u.name as officer',
            ])
            ->selectRaw('(SELECT COUNT(*) FROM stock_receipt_items i WHERE i.receipt_id = r.id) AS variants')
            ->selectRaw('(SELECT COALESCE(SUM(i.qty_received), 0) FROM stock_receipt_items i WHERE i.receipt_id = r.id) AS total_qty');

        if ($q !== '') {
            $like = SqlHelper::likeOperator();
            $pattern = SqlHelper::likePattern($q);

            $query->where(function ($sub) use ($like, $pattern) {
                $sub->where('r.receipt_no', $like, $pattern)
                    ->orWhere('r.delivery_ref', $like, $pattern)
                    ->orWhere('s.name', $like, $pattern)
                    ->orWhere('po.po_number', $like, $pattern);
            });
        }

        if (! empty($validated['start'])) {
            $query->whereDate('r.receipt_date', '>=', $validated['start']);
        }

        if (! empty($validated['end'])) {
            $query->whereDate('r.receipt_date', '<=', $validated['end']);
        }

        $receipts = $query
            ->orderByDesc('r.receipt_date')
            ->orderByDesc('r.id')
            ->paginate($perPage)
            ->withQueryString();

        return view('pages.stock.receipts', [
            'receipts' => $receipts,
            'perPage' => $perPage,
        ]);
    }

    public function show(int $id)
    {
        $receipt = DB::table('stock_receipts as r')
            ->leftJoin('suppliers as s', 's.id', '=', 'r.supplier_id')
            ->leftJoin('purchase_orders as po', 'po.id', '=', 'r.purchase_order_id')
            ->join('users as u', 'u.id', '=', 'r.received_by')
            ->leftJoin('users as vu', 'vu.id', '=', 'r.voided_by')
            ->where('r.id', $id)
            ->first([
                'r.*',
                's.name as supplier',
                'po.po_number',
                'u.name as officer',
                'vu.name as voided_by_name',
            ]);

        abort_if(! $receipt, 404);

        $items = DB::table('stock_receipt_items as i')
            ->join('product_variants as v', 'v.id', '=', 'i.variant_id')
            ->join('products as p', 'p.id', '=', 'v.product_id')
            ->where('i.receipt_id', $id)
            ->orderBy('p.name')
            ->orderBy('v.name')
            ->get([
                'p.name as product_name',
                'v.name as variant_name',
                'v.sku',
                'v.unit',
                'i.qty_received',
                'i.unit_cost',
            ]);

        return view('pages.stock.receipt-show', [
            'receipt' => $receipt,
            'items' => $items,
            'warehouse' => StockController::WAREHOUSE,
        ]);
    }

    public function exportReceiptPdf(int $id)
    {
        // Mengambil informasi utama penerimaan barang.
        $receipt = DB::table('stock_receipts as r')
            ->leftJoin('suppliers as s', 's.id', '=', 'r.supplier_id')
            ->leftJoin('purchase_orders as po', 'po.id', '=', 'r.purchase_order_id')
            ->join('users as u', 'u.id', '=', 'r.received_by')
            ->leftJoin('users as vu', 'vu.id', '=', 'r.voided_by')
            ->where('r.id', $id)
            ->first([
                'r.*',
                's.name as supplier',
                'po.po_number',
                'u.name as officer',
                'vu.name as voided_by_name',
            ]);

        abort_if(! $receipt, 404);

        // Mengambil seluruh detail barang yang diterima.
        $items = DB::table('stock_receipt_items as i')
            ->join('product_variants as v', 'v.id', '=', 'i.variant_id')
            ->join('products as p', 'p.id', '=', 'v.product_id')
            ->where('i.receipt_id', $id)
            ->orderBy('p.name')
            ->orderBy('v.name')
            ->get([
                'p.name as product_name',
                'v.name as variant_name',
                'v.sku',
                'v.unit',
                'i.qty_received',
                'i.unit_cost',
            ]);

        // Menghitung jumlah baris barang.
        $totalLines = $items->count();

        // Membentuk dokumen PDF.
        $pdf = Pdf::loadView('reports.stock-receipt-pdf', [
            'receipt' => $receipt,
            'items' => $items,
            'warehouse' => StockController::WAREHOUSE,
            'totalLines' => $totalLines,
            'generatedAt' => now()->format('d/m/Y H:i:s'),
        ])->setPaper('a4', 'portrait');

        return $pdf->download(
            'bukti-penerimaan-'.$receipt->receipt_no.'.pdf'
        );
    }

    /** Form stok masuk. Dengan ?po=ID, varian & jumlah terisi dari sisa PO. */
    public function create(Request $request)
    {
        $po = null;
        $initial = [];
        $poItems = [];

        if ($request->filled('po')) {
            $po = DB::table('purchase_orders')
                ->where('id', (int) $request->input('po'))
                ->whereIn('status', ['ordered', 'partial'])
                ->first();

            if (! $po) {
                $fallback = $request->user()?->hasRole('staff_pembelian')
                    ? route('purchase-orders.index')
                    : route('goods-receipts.index');

                return redirect($fallback)
                    ->with('error', 'PO tidak ditemukan atau belum/sudah tidak bisa menerima barang.');
            }

            $poRows = DB::table('purchase_order_items')
                ->where('purchase_order_id', $po->id)
                ->get(['variant_id', 'qty_ordered', 'qty_received']);

            foreach ($poRows as $row) {
                $remaining = max((int) $row->qty_ordered - (int) $row->qty_received, 0);

                // Jumlah awal di form = sisa pesanan (hanya yang masih ada sisa).
                if ($remaining > 0) {
                    $initial[$row->variant_id] = $remaining;
                }

                // Info PO per varian: dipesan, sudah diterima, sisa.
                $poItems[$row->variant_id] = [
                    'ordered' => (int) $row->qty_ordered,
                    'received' => (int) $row->qty_received,
                    'remaining' => $remaining,
                ];
            }
        }

        // Pulihkan jumlah yang diisi apabila validasi gagal.
        $old = collect(old('items', []))
            ->filter(fn ($item) => isset($item['variant_id']))
            ->mapWithKeys(fn ($item) => [
                (string) $item['variant_id'] => $item['qty'] ?? '',
            ])
            ->all();

        if ($old) {
            $initial = $old;
        }

        $variants = DB::table('product_variants as v')
            ->join('products as p', 'p.id', '=', 'v.product_id')
            ->where('v.status', 'active')
            ->where('p.status', 'active')
            ->whereNull('v.merged_into_variant_id')
            ->orderBy('p.name')
            ->orderBy('v.name')
            ->get([
                'v.id',
                'v.sku',
                'v.name as variant',
                'v.unit',
                'v.current_stock as stock',
                'p.name',
            ])
            ->map(fn ($v) => [
                'id' => (int) $v->id,
                'name' => $v->name,
                'variant' => $v->variant,
                'sku' => $v->sku,
                'unit' => $v->unit,
                'stock' => (int) $v->stock,
            ])
            ->values();

        $suppliers = DB::table('suppliers')
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name']);

        // PO yang masih bisa menerima barang (untuk dropdown "Dasar penerimaan").
        $openPos = DB::table('purchase_orders as po')
            ->join('suppliers as s', 's.id', '=', 'po.supplier_id')
            ->whereIn('po.status', ['ordered', 'partial'])
            ->orderByDesc('po.order_date')
            ->orderByDesc('po.id')
            ->get(['po.id', 'po.po_number', 'po.order_date', 's.name as supplier']);

        return view('pages.stock.incoming', [
            'variants' => $variants,
            'initial' => (object) $initial,
            'poItems' => (object) $poItems,
            'suppliers' => $suppliers,
            'po' => $po,
            'openPos' => $openPos,
            'warehouses' => [StockController::WAREHOUSE],
            'receiptNumber' => $this->nextReceiptNumber(),
            'officer' => $this->actor()->name,
        ]);
    }

    /** Simpan dokumen penerimaan, tambah stok, dan catat pergerakannya. */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'received_at' => ['required', 'date'],
            'warehouse' => ['nullable', 'in:'.StockController::WAREHOUSE],
            'supplier_id' => ['nullable', 'integer', Rule::exists('suppliers', 'id')],
            'purchase_order_id' => ['nullable', 'integer', 'exists:purchase_orders,id'],
            'delivery_ref' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.variant_id' => ['required', 'integer', 'distinct', 'min:1'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:2147483647'],
        ], [
            'items.required' => 'Pilih minimal satu varian.',
            'items.min' => 'Pilih minimal satu varian.',
            'items.*.variant_id.required' => 'Varian tidak valid.',
            'items.*.variant_id.distinct' => 'Varian yang sama tidak boleh dipilih dua kali.',
            'items.*.qty.required' => 'Jumlah diterima wajib diisi.',
            'items.*.qty.integer' => 'Jumlah diterima harus berupa bilangan bulat.',
            'items.*.qty.min' => 'Jumlah diterima minimal satu.',
        ]);

        $userId = $this->actor()->id;
        $receiptId = null;

        for ($attempt = 1; $attempt <= 3; $attempt++) {
            $receiptId = null;
            try {
                DB::transaction(function () use ($validated, $userId, &$receiptId) {
                    $now = now();
                    $items = collect($validated['items'])->map(fn ($i) => [
                        'variant_id' => (int) $i['variant_id'],
                        'qty' => (int) $i['qty'],
                    ]);

                    // Kunci PO (jika ada) SEBELUM mengunci product_variants agar urutan lock konsisten dengan void().
                    $poId = $validated['purchase_order_id'] ?? null;
                    $po = null;
                    $poItems = collect();
                    $supplierId = $validated['supplier_id'] ?? null;

                    if ($poId) {
                        $po = DB::table('purchase_orders')
                            ->where('id', $poId)
                            ->lockForUpdate()
                            ->first();

                        if (! in_array($po->status, ['ordered', 'partial'], true)) {
                            throw ValidationException::withMessages([
                                'items' => 'PO ini tidak dapat menerima barang (status: '.$po->status.').',
                            ]);
                        }

                        $supplierId = $po->supplier_id;

                        $poItems = DB::table('purchase_order_items')
                            ->where('purchase_order_id', $poId)
                            ->lockForUpdate()
                            ->get()
                            ->keyBy('variant_id');
                    } elseif ($supplierId) {
                        $supplierActive = DB::table('suppliers')
                            ->where('id', $supplierId)
                            ->where('is_active', true)
                            ->exists();

                        if (! $supplierActive) {
                            throw ValidationException::withMessages([
                                'supplier_id' => 'Supplier yang dipilih sudah tidak aktif.',
                            ]);
                        }
                    }

                    // Kunci varian (urut ID) agar stok konsisten.
                    $variants = DB::table('product_variants as v')
                        ->join('products as p', 'p.id', '=', 'v.product_id')
                        ->whereIn('v.id', $items->pluck('variant_id')->sort()->values())
                        ->select([
                            'v.id',
                            'v.current_stock',
                            'v.cost_price',
                            'v.status as variant_status',
                            'v.merged_into_variant_id',
                            'p.name as product_name',
                            'v.name as variant_name',
                            'p.status as product_status',
                        ])
                        ->orderBy('v.id')
                        ->lockForUpdate()
                        ->get()
                        ->keyBy('id');

                    if ($variants->count() !== $items->count()) {
                        throw ValidationException::withMessages([
                            'items' => 'Ada varian yang tidak ditemukan.',
                        ]);
                    }

                    foreach ($items as $item) {
                        $v = $variants->get($item['variant_id']);

                        if ((int) $v->current_stock + $item['qty'] > 2147483647) {
                            throw ValidationException::withMessages([
                                'items' => "Stok {$v->product_name} - {$v->variant_name} melebihi batas maksimum sistem.",
                            ]);
                        }

                        if (
                            $v->variant_status !== 'active' ||
                            $v->product_status !== 'active' ||
                            $v->merged_into_variant_id !== null
                        ) {
                            throw ValidationException::withMessages([
                                'items' => "Varian {$v->product_name} - {$v->variant_name} tidak aktif atau sudah digabung.",
                            ]);
                        }
                    }

                    // Jika berasal dari PO: cek sisa jumlah tiap varian.
                    if ($poId) {
                        $hasOver = false;

                        foreach ($items as $item) {
                            $poItem = $poItems->get($item['variant_id']);
                            $v = $variants->get($item['variant_id']);
                            $label = "{$v->product_name} - {$v->variant_name}";

                            if (! $poItem) {
                                throw ValidationException::withMessages([
                                    'items' => "Varian {$label} tidak ada di PO {$po->po_number}.",
                                ]);
                            }

                            if ((int) $poItem->qty_received + $item['qty'] > 2147483647) {
                                throw ValidationException::withMessages([
                                    'items' => "Jumlah diterima untuk {$label} melebihi batas maksimum sistem.",
                                ]);
                            }

                            $remaining = max($poItem->qty_ordered - $poItem->qty_received, 0);

                            // Kelebihan kirim diperbolehkan, tapi harus dijelaskan di catatan.
                            if ($item['qty'] > $remaining) {
                                $hasOver = true;
                            }
                        }

                        if ($hasOver && trim((string) ($validated['notes'] ?? '')) === '') {
                            throw ValidationException::withMessages([
                                'notes' => 'Ada jumlah yang melebihi sisa PO (kelebihan kirim). Catatan wajib diisi.',
                            ]);
                        }
                    }

                    $receiptId = DB::table('stock_receipts')->insertGetId([
                        'receipt_no' => $this->nextReceiptNumber(true),
                        'receipt_date' => $validated['received_at'],
                        'supplier_id' => $supplierId,
                        'purchase_order_id' => $poId,
                        'delivery_ref' => $validated['delivery_ref'] ?? null,
                        'notes' => $validated['notes'] ?? null,
                        'received_by' => $userId,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);

                    foreach ($items as $item) {
                        $v = $variants->get($item['variant_id']);
                        $before = (int) $v->current_stock;
                        $after = $before + $item['qty'];

                        // Harga beli diambil dari PO. Penerimaan tanpa PO memakai harga pokok varian saat ini.
                        $oldCost = (float) $v->cost_price;
                        $unitCost = $poId
                            ? (float) ($poItems->get($item['variant_id'])->unit_cost ?? 0)
                            : $oldCost;

                        $newCost = $this->averageCost($before, $oldCost, $item['qty'], $unitCost);

                        DB::table('stock_receipt_items')->insert([
                            'receipt_id' => $receiptId,
                            'variant_id' => $item['variant_id'],
                            'qty_received' => $item['qty'],
                            'unit_cost' => $unitCost,
                        ]);

                        DB::table('product_variants')
                            ->where('id', $item['variant_id'])
                            ->update([
                                'current_stock' => $after,
                                'cost_price' => $newCost,
                                'updated_at' => $now,
                            ]);

                        DB::table('stock_movements')->insert([
                            'variant_id' => $item['variant_id'],
                            'movement_type' => 'receipt',
                            'qty_change' => $item['qty'],
                            'stock_before' => $before,
                            'stock_after' => $after,
                            'reference_type' => 'stock_receipt',
                            'reference_id' => $receiptId,
                            'created_by' => $userId,
                            'created_at' => $now,
                        ]);

                        if ($poId) {
                            DB::table('purchase_order_items')
                                ->where('purchase_order_id', $poId)
                                ->where('variant_id', $item['variant_id'])
                                ->increment('qty_received', $item['qty']);
                        }
                    }

                    // Status PO mengikuti penerimaan yang sudah tercatat.
                    if ($poId) {
                        $open = DB::table('purchase_order_items')
                            ->where('purchase_order_id', $poId)
                            ->whereRaw('qty_received < qty_ordered')
                            ->exists();

                        DB::table('purchase_orders')->where('id', $poId)->update([
                            'status' => $open ? 'partial' : 'received',
                            'updated_at' => $now,
                        ]);
                    }
                });
                break;
            } catch (UniqueConstraintViolationException $e) {
                if ($attempt === 3) {
                    throw $e;
                }
            }
        }

        // Email ringkasan stok masuk, dikirim setelah transaksi berhasil.
        StockAlertService::notifyReceipt($receiptId);

        return redirect()
            ->route('stock.receipts.show', $receiptId)
            ->with('success', 'Stok masuk berhasil disimpan.');
    }

    /** Batalkan penerimaan: stok dikurangi kembali & jumlah diterima di PO dikembalikan. */
    public function void(Request $request, int $id)
    {
        $validated = $request->validate([
            'void_reason' => ['required', 'string', 'max:500'],
        ], [
            'void_reason.required' => 'Alasan pembatalan wajib diisi.',
        ]);

        $userId = $this->actor()->id;
        $changes = [];

        try {
            DB::transaction(function () use ($id, $validated, $userId, &$changes) {
                $now = now();

                $receipt = DB::table('stock_receipts')
                    ->where('id', $id)
                    ->lockForUpdate()
                    ->first();

                abort_if(! $receipt, 404);

                if ($receipt->status !== 'posted') {
                    throw ValidationException::withMessages([
                        'void_reason' => 'Penerimaan ini sudah dibatalkan.',
                    ]);
                }

                // PO yang sudah ditutup/dibatalkan tidak boleh "dibuka" lagi lewat void.
                if ($receipt->purchase_order_id) {
                    $po = DB::table('purchase_orders')
                        ->where('id', $receipt->purchase_order_id)
                        ->lockForUpdate()
                        ->first();

                    if ($po && in_array($po->status, ['closed_partial', 'cancelled'], true)) {
                        throw ValidationException::withMessages([
                            'void_reason' => "PO {$po->po_number} sudah ditutup/dibatalkan, penerimaannya tidak dapat dibatalkan.",
                        ]);
                    }
                }

                $items = DB::table('stock_receipt_items')
                    ->where('receipt_id', $id)
                    ->orderBy('variant_id')
                    ->get();

                // Kunci varian (urut ID) agar stok & cost_price konsisten.
                $variants = DB::table('product_variants as v')
                    ->join('products as p', 'p.id', '=', 'v.product_id')
                    ->whereIn('v.id', $items->pluck('variant_id'))
                    ->orderBy('v.id')
                    ->lockForUpdate()
                    ->get(['v.id', 'v.current_stock', 'v.cost_price', 'v.name as variant_name', 'p.name as product_name'])
                    ->keyBy('id');

                // Stok tidak boleh jadi minus (barang mungkin sudah terjual).
                foreach ($items as $item) {
                    $v = $variants->get($item->variant_id);

                    if ((int) $v->current_stock < (int) $item->qty_received) {
                        throw ValidationException::withMessages([
                            'void_reason' => "Stok {$v->product_name} - {$v->variant_name} tinggal {$v->current_stock}, "
                                ."kurang dari jumlah penerimaan ({$item->qty_received}). "
                                .'Sebagian barang sudah keluar, gunakan stok opname.',
                        ]);
                    }
                }

                foreach ($items as $item) {
                    $v = $variants->get($item->variant_id);
                    $before = (int) $v->current_stock;
                    $qty = (int) $item->qty_received;
                    $after = $before - $qty;

                    $updateData = [
                        'current_stock' => $after,
                        'updated_at' => $now,
                    ];

                    $unitCost = (float) ($item->unit_cost ?? 0);
                    if ($receipt->purchase_order_id && $unitCost > 0) {
                        $oldCost = (float) ($v->cost_price ?? 0);
                        $newCost = null;

                        $receiptMovementId = (int) (DB::table('stock_movements')
                            ->where('reference_type', 'stock_receipt')
                            ->where('reference_id', $id)
                            ->where('variant_id', $item->variant_id)
                            ->where('movement_type', 'receipt')
                            ->value('id') ?? 0);

                        $hasInterveningMovements = $receiptMovementId > 0
                            ? DB::table('stock_movements')
                                ->where('variant_id', $item->variant_id)
                                ->where('id', '>', $receiptMovementId)
                                ->exists()
                            : true;

                        if ($after > 0 && ! $hasInterveningMovements) {
                            $remainingValue = ($before * $oldCost) - ($qty * $unitCost);
                            if ($remainingValue > 0) {
                                $newCost = round($remainingValue / $after, 2);
                            }
                        }

                        if ($newCost === null) {
                            $lastPostedCost = DB::table('stock_receipt_items as ri')
                                ->join('stock_receipts as sr', 'sr.id', '=', 'ri.receipt_id')
                                ->where('ri.variant_id', $item->variant_id)
                                ->where('sr.id', '!=', $id)
                                ->where('sr.status', 'posted')
                                ->whereNotNull('sr.purchase_order_id')
                                ->where('ri.unit_cost', '>', 0)
                                ->orderByDesc('sr.id')
                                ->value('ri.unit_cost');

                            $newCost = $lastPostedCost !== null ? round((float) $lastPostedCost, 2) : 0.0;
                        }

                        $updateData['cost_price'] = $newCost;
                    }

                    DB::table('product_variants')
                        ->where('id', $item->variant_id)
                        ->update($updateData);

                    DB::table('stock_movements')->insert([
                        'variant_id' => $item->variant_id,
                        'movement_type' => 'receipt_void',
                        'qty_change' => -((int) $item->qty_received),
                        'stock_before' => $before,
                        'stock_after' => $after,
                        'reference_type' => 'stock_receipt',
                        'reference_id' => $id,
                        'created_by' => $userId,
                        'created_at' => $now,
                    ]);

                    if ($receipt->purchase_order_id) {
                        DB::table('purchase_order_items')
                            ->where('purchase_order_id', $receipt->purchase_order_id)
                            ->where('variant_id', $item->variant_id)
                            ->decrement('qty_received', (int) $item->qty_received);
                    }

                    $changes[] = [
                        'variant_id' => $item->variant_id,
                        'before' => $before,
                        'after' => $after,
                    ];
                }

                // Status PO dihitung ulang dari jumlah yang masih tercatat diterima.
                if ($receipt->purchase_order_id) {
                    $hasReceived = DB::table('purchase_order_items')
                        ->where('purchase_order_id', $receipt->purchase_order_id)
                        ->where('qty_received', '>', 0)
                        ->exists();

                    $open = DB::table('purchase_order_items')
                        ->where('purchase_order_id', $receipt->purchase_order_id)
                        ->whereRaw('qty_received < qty_ordered')
                        ->exists();

                    DB::table('purchase_orders')
                        ->where('id', $receipt->purchase_order_id)
                        ->update([
                            'status' => ! $hasReceived ? 'ordered' : ($open ? 'partial' : 'received'),
                            'updated_at' => $now,
                        ]);
                }

                DB::table('stock_receipts')->where('id', $id)->update([
                    'status' => 'voided',
                    'voided_at' => $now,
                    'voided_by' => $userId,
                    'void_reason' => $validated['void_reason'],
                    'updated_at' => $now,
                ]);
            });
        } catch (ValidationException $e) {
            return back()->with('error', collect($e->errors())->flatten()->first());
        }

        // Email stok habis / perlu reorder jika stok turun melewati batas.
        StockAlertService::notify($changes);

        return redirect()
            ->route('stock.receipts.show', $id)
            ->with('success', 'Penerimaan dibatalkan. Stok dikembalikan. Catat ulang penerimaan yang benar jika diperlukan.');
    }

    /** Nomor dokumen berurut per hari, mis. IN-20261018-001. */
    /**
     * Harga pokok rata-rata tertimbang setelah barang masuk.
     * Stok lama dengan harga pokok 0 atau stok kosong tidak ikut dihitung.
     * Harga beli 0 (belum diisi di PO) tidak mengubah harga pokok.
     */
    private function averageCost(int $stockBefore, float $oldCost, int $qty, float $unitCost): float
    {
        if ($unitCost <= 0) {
            return round($oldCost, 2);
        }

        if ($stockBefore <= 0 || $oldCost <= 0) {
            return round($unitCost, 2);
        }

        return round((($stockBefore * $oldCost) + ($qty * $unitCost)) / ($stockBefore + $qty), 2);
    }

    private function nextReceiptNumber(bool $forUpdate = false): string
    {
        $stamp = 'IN-'.Carbon::now()->format('Ymd').'-';

        $last = DB::table('stock_receipts')
            ->where('receipt_no', 'like', $stamp.'%')
            ->orderByDesc('id')
            ->when($forUpdate, fn ($q) => $q->lockForUpdate())
            ->value('receipt_no');

        $suffix = $last ? substr($last, strlen($stamp)) : '0';
        $next = is_numeric($suffix) ? ((int) $suffix) + 1 : 1;

        return $stamp.str_pad((string) $next, 3, '0', STR_PAD_LEFT);
    }
}
