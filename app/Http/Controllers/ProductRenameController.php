<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductRenameLog;
use App\Models\ProductVariant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProductRenameController extends Controller
{
    // Ubah nama PRODUK INDUK
    public function product(Request $request, $id)
    {
        $product = Product::findOrFail($id);

        $request->merge(['name' => trim((string) $request->input('name'))]);

        $validated = $request->validate([
            'name'   => ['required', 'string', 'max:255',
                         Rule::unique('products', 'name')->ignore($product->id)],
            'reason' => ['nullable', 'string', 'max:255'],
        ], [
            'name.required' => 'Nama baru wajib diisi.',
            'name.unique'   => 'Nama produk sudah digunakan.',
            'name.max'      => 'Nama produk maksimal 255 karakter.',
            'reason.max'    => 'Alasan maksimal 255 karakter.',
        ]);

        $oldName = null;

        $error = DB::transaction(function () use ($id, $validated, $request, &$oldName) {
            $locked = Product::query()->lockForUpdate()->findOrFail($id);
            $oldName = $locked->name;

            if ($validated['name'] === $oldName) {
                return 'Nama baru sama dengan nama saat ini.';
            }

            $locked->update(['name' => $validated['name']]);

            ProductRenameLog::create([
                'entity_type' => 'product',
                'product_id'  => $locked->id,
                'variant_id'  => null,
                'old_name'    => $oldName,
                'new_name'    => $validated['name'],
                'reason'      => $validated['reason'] ?? null,
                'changed_by'  => $request->user()->id,
                'changed_at'  => now(),
            ]);

            return null;
        });

        if ($error !== null) {
            return back()->with('error', $error);
        }

        return redirect()->route('products.show', $product->id)
            ->with('success', 'Nama produk diubah dari "' . $oldName . '" menjadi "' . $validated['name'] . '".');
    }

    // Ubah nama VARIAN
    public function variant(Request $request, $id, $variantId)
    {
        $variant = ProductVariant::where('id', $variantId)
            ->where('product_id', $id)
            ->firstOrFail();

        if ($variant->isMerged()) {
            return back()->with('error', 'Varian yang sudah digabung tidak dapat diubah namanya.');
        }

        $request->merge(['name' => trim((string) $request->input('name'))]);

        $validated = $request->validate([
            'name'   => ['required', 'string', 'max:255',
                         // nama varian tidak boleh kembar dalam produk yang sama (kecuali varian yang sudah digabung)
                         Rule::unique('product_variants', 'name')
                             ->where(fn ($q) => $q->where('product_id', $id)
                                 ->where('status', '!=', 'merged')
                                 ->whereNull('merged_into_variant_id'))
                             ->ignore($variant->id)],
            'reason' => ['nullable', 'string', 'max:255'],
        ], [
            'name.required' => 'Nama baru wajib diisi.',
            'name.unique'   => 'Nama varian sudah dipakai di produk ini.',
            'name.max'      => 'Nama varian maksimal 255 karakter.',
            'reason.max'    => 'Alasan maksimal 255 karakter.',
        ]);

        $oldName = null;

        $error = DB::transaction(function () use ($id, $variantId, $validated, $request, &$oldName) {
            $locked = ProductVariant::where('id', $variantId)
                ->where('product_id', $id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->isMerged()) {
                return 'Varian yang sudah digabung tidak dapat diubah namanya.';
            }

            $oldName = $locked->name;

            if ($validated['name'] === $oldName) {
                return 'Nama baru sama dengan nama saat ini.';
            }

            $locked->update(['name' => $validated['name']]);

            ProductRenameLog::create([
                'entity_type' => 'variant',
                'product_id'  => $id,
                'variant_id'  => $locked->id,
                'old_name'    => $oldName,
                'new_name'    => $validated['name'],
                'reason'      => $validated['reason'] ?? null,
                'changed_by'  => $request->user()->id,
                'changed_at'  => now(),
            ]);

            return null;
        });

        if ($error !== null) {
            return back()->with('error', $error);
        }

        return redirect()->route('products.show', $id)
            ->with('success', 'Nama varian diubah dari "' . $oldName . '" menjadi "' . $validated['name'] . '".');
    }
}