<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Harga pokok (rata-rata tertimbang) per varian, diperbarui tiap penerimaan barang dari PO.
        Schema::table('product_variants', function (Blueprint $table) {
            $table->decimal('cost_price', 15, 2)->default(0)->after('selling_price');
        });

        // Harga beli per satuan saat barang diterima (salinan, tidak berubah walau harga PO berubah).
        Schema::table('stock_receipt_items', function (Blueprint $table) {
            $table->decimal('unit_cost', 15, 2)->default(0)->after('qty_received');
        });
    }

    public function down(): void
    {
        Schema::table('stock_receipt_items', function (Blueprint $table) {
            $table->dropColumn('unit_cost');
        });

        Schema::table('product_variants', function (Blueprint $table) {
            $table->dropColumn('cost_price');
        });
    }
};
