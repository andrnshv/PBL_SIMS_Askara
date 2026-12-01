<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductVariant;
use App\Support\SupabaseStorage;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ProductVariantController extends Controller
{
    public function create($id)
    {
        $product = Product::findOrFail($id);
        $units = $this->unitOptions();

        return view('pages.products.variants.create', compact('product', 'units'));
    }

    public function store(Request $request, $id)
    {
        $product = Product::findOrFail($id);

        $request->merge([
            'unit' => $this->normalizeUnit((string) $request->input('unit')),
        ]);

        $validated = $request->validate([
            'sku' => [
                'required',
                'string',
                'max:255',
                Rule::unique('product_variants', 'sku'),
            ],
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('product_variants', 'name')->where(
                    fn ($q) => $q->where('product_id', $id)
                        ->where('status', '!=', 'merged')
                        ->whereNull('merged_into_variant_id')
                ),
            ],
            'unit' => ['required', 'string', 'max:50'],
            'selling_price' => ['required', 'numeric', 'min:0', 'max:9999999999999.99'],
            'reorder_point' => ['required', 'integer', 'min:0', 'max:2147483647'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'sku.required' => 'SKU wajib diisi.',
            'sku.unique' => 'SKU sudah digunakan oleh varian lain.',
            'name.required' => 'Nama varian wajib diisi.',
            'name.unique' => 'Nama varian sudah dipakai di produk ini.',
            'unit.required' => 'Satuan wajib diisi.',
            'selling_price.required' => 'Harga jual wajib diisi.',
            'selling_price.numeric' => 'Harga jual harus berupa angka.',
            'selling_price.min' => 'Harga jual tidak boleh negatif.',
            'selling_price.max' => 'Harga jual terlalu besar.',
            'reorder_point.required' => 'Reorder point wajib diisi.',
            'reorder_point.integer' => 'Reorder point harus berupa bilangan bulat.',
            'reorder_point.min' => 'Reorder point tidak boleh negatif.',
            'reorder_point.max' => 'Reorder point terlalu besar.',
            'status.required' => 'Status varian wajib dipilih.',
            'status.in' => 'Status varian tidak valid.',
            'image.image' => 'File harus berupa gambar.',
            'image.mimes' => 'Foto harus berformat JPG, PNG, atau WEBP.',
            'image.max' => 'Ukuran foto maksimal 2 MB.',
        ]);

        $imagePath = $this->uploadImage($request);
        $now = now();

        try {
            DB::table('product_variants')->insert([
                'product_id' => $product->id,
                'sku' => trim($validated['sku']),
                'name' => trim($validated['name']),
                'unit' => trim($validated['unit']),
                'selling_price' => $validated['selling_price'],
                'current_stock' => 0,
                'reorder_point' => $validated['reorder_point'],
                'status' => $validated['status'],
                'image_path' => $imagePath,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Throwable $e) {
            // Simpan ke database gagal: hapus foto yang sudah terlanjur diunggah.
            $this->deleteImage($imagePath);
            throw $e;
        }

        return redirect()
            ->route('products.show', $product->id)
            ->with('success', 'Varian "' . $validated['name'] . '" berhasil ditambahkan.');
    }

    public function edit($id, $variantId)
    {
        $product = DB::table('products')
            ->where('id', $id)
            ->first();

        abort_if(!$product, 404);

        $variant = DB::table('product_variants')
            ->where('id', $variantId)
            ->where('product_id', $id)
            ->first();

        abort_if(!$variant, 404);

        // Varian yang sudah digabung tidak dapat diedit.
        abort_if($variant->status === 'merged' || $variant->merged_into_variant_id !== null, 404);

        return view('pages.products.variants.edit', [
            'product' => $product,
            'variant' => $variant,
            'units'   => $this->unitOptions(),
        ]);
    }

    public function update(Request $request, $id, $variantId)
    {
        $product = DB::table('products')
            ->where('id', $id)
            ->first();

        abort_if(!$product, 404);

        $variant = DB::table('product_variants')
            ->where('id', $variantId)
            ->where('product_id', $id)
            ->first();

        abort_if(!$variant, 404);

        // Varian yang sudah digabung tidak dapat diedit.
        abort_if($variant->status === 'merged' || $variant->merged_into_variant_id !== null, 404);

        $request->merge([
            'unit' => $this->normalizeUnit((string) $request->input('unit')),
        ]);

        $validated = $request->validate([
            'sku' => [
                'required',
                'string',
                'max:255',
                Rule::unique('product_variants', 'sku')->ignore($variantId, 'id'),
            ],
            'unit' => ['required', 'string', 'max:50'],
            'selling_price' => ['required', 'numeric', 'min:0', 'max:9999999999999.99'],
            'reorder_point' => ['required', 'integer', 'min:0', 'max:2147483647'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove_image' => ['nullable', 'boolean'],
        ], [
            'sku.required' => 'SKU wajib diisi.',
            'sku.max' => 'SKU maksimal 255 karakter.',
            'sku.unique' => 'SKU sudah digunakan oleh varian lain.',
            'unit.required' => 'Satuan wajib diisi.',
            'unit.max' => 'Satuan maksimal 50 karakter.',
            'selling_price.required' => 'Harga jual wajib diisi.',
            'selling_price.numeric' => 'Harga jual harus berupa angka.',
            'selling_price.min' => 'Harga jual tidak boleh negatif.',
            'selling_price.max' => 'Harga jual terlalu besar.',
            'reorder_point.required' => 'Reorder point wajib diisi.',
            'reorder_point.integer' => 'Reorder point harus berupa bilangan bulat.',
            'reorder_point.min' => 'Reorder point tidak boleh negatif.',
            'reorder_point.max' => 'Reorder point terlalu besar.',
            'status.required' => 'Status varian wajib dipilih.',
            'status.in' => 'Status varian tidak valid.',
            'image.image' => 'File harus berupa gambar.',
            'image.mimes' => 'Foto harus berformat JPG, PNG, atau WEBP.',
            'image.max' => 'Ukuran foto maksimal 2 MB.',
        ]);

        // Tentukan path foto yang tersimpan setelah update:
        // foto baru -> ganti, centang hapus -> kosongkan, selain itu -> tetap.
        $oldPath = $variant->image_path;
        $newPath = $this->uploadImage($request);
        $imagePath = $oldPath;

        if ($newPath) {
            $imagePath = $newPath;
        } elseif ($request->boolean('remove_image')) {
            $imagePath = null;
        }

        // Perbarui data tanpa mengubah current_stock dan tanpa mengubah name (name lewat ProductRenameController).
        try {
            DB::transaction(function () use ($variantId, $id, $validated, $imagePath) {
                $locked = DB::table('product_variants')
                    ->where('id', $variantId)
                    ->where('product_id', $id)
                    ->lockForUpdate()
                    ->first();

                if (! $locked || $locked->status === 'merged' || $locked->merged_into_variant_id !== null) {
                    abort(404);
                }

                DB::table('product_variants')
                    ->where('id', $variantId)
                    ->where('product_id', $id)
                    ->update([
                        'sku' => $validated['sku'],
                        'unit' => $validated['unit'],
                        'selling_price' => $validated['selling_price'],
                        'reorder_point' => $validated['reorder_point'],
                        'status' => $validated['status'],
                        'image_path' => $imagePath,
                        'updated_at' => now(),
                    ]);
            });
        } catch (\Throwable $e) {
            $this->deleteImage($newPath);
            throw $e;
        }

        // Foto lama dibuang dari bucket hanya setelah database berhasil diperbarui.
        if ($oldPath && $oldPath !== $imagePath) {
            $this->deleteImage($oldPath);
        }

        return redirect()
            ->route('products.show', $id)
            ->with('success', 'Varian produk berhasil diperbarui.');
    }

    public function destroy($id, $variantId)
    {
        try {
            $result = DB::transaction(function () use ($id, $variantId) {
                $variant = ProductVariant::query()
                    ->where('id', $variantId)
                    ->where('product_id', $id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($variant->isMerged()) {
                    return [
                        'error' => 'Varian "' . $variant->name . '" sudah digabungkan ke varian lain sehingga tidak dapat dihapus. Riwayatnya dipertahankan.',
                    ];
                }

                if ($variant->hasTransactionHistory()) {
                    return [
                        'error' => 'Varian "' . $variant->name . '" tidak dapat dihapus karena sudah memiliki stok atau riwayat transaksi. Ubah statusnya menjadi Tidak Aktif lewat menu Edit.',
                    ];
                }

                $name = $variant->name;
                $imagePath = $variant->image_path;
                $variant->delete();

                return ['name' => $name, 'imagePath' => $imagePath];
            });
        } catch (QueryException $e) {
            return redirect()
                ->route('products.show', $id)
                ->with('error', 'Varian tidak dapat dihapus karena masih terhubung dengan data transaksi.');
        }

        if (isset($result['error'])) {
            return redirect()
                ->route('products.show', $id)
                ->with('error', $result['error']);
        }

        $this->deleteImage($result['imagePath']);

        return redirect()
            ->route('products.show', $id)
            ->with('success', 'Varian "' . $result['name'] . '" berhasil dihapus.');
    }

    // Unggah foto ke bucket Supabase. Mengembalikan path, atau null jika tidak ada file.
    private function uploadImage(Request $request): ?string
    {
        if (! $request->hasFile('image')) {
            return null;
        }

        try {
            return SupabaseStorage::upload($request->file('image'));
        } catch (\Throwable $e) {
            report($e);

            throw ValidationException::withMessages([
                'image' => 'Foto gagal diunggah ke penyimpanan. Coba lagi.',
            ]);
        }
    }

    // Hapus foto dari bucket. Kegagalan hanya dicatat, tidak menggagalkan proses utama.
    private function deleteImage(?string $path): void
    {
        if (! $path) {
            return;
        }

        try {
            SupabaseStorage::delete($path);
        } catch (\Throwable $e) {
            report($e);
        }
    }

    // Daftar satuan yang sudah dipakai di database
    private function unitOptions()
    {
        return ProductVariant::query()
            ->whereNotNull('unit')
            ->where('unit', '!=', '')
            ->distinct()
            ->orderBy('unit')
            ->pluck('unit')
            ->unique(fn ($u) => mb_strtolower($u))
            ->sort(SORT_NATURAL | SORT_FLAG_CASE)
            ->values();
    }

    // Samakan penulisan dengan satuan yang sudah ada (beda huruf besar/kecil saja)
    private function normalizeUnit(string $unit): string
    {
        $unit = trim($unit);

        return ProductVariant::query()
            ->whereRaw('lower(unit) = ?', [mb_strtolower($unit)])
            ->value('unit') ?? $unit;
    }
}