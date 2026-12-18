<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('order_items') && Schema::hasColumn('order_items', 'quantity')) {
            Schema::table('order_items', function (Blueprint $table): void {
                $table->decimal('quantity', 12, 3)->default(1)->change();
            });
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('order_items') || ! Schema::hasColumn('order_items', 'quantity')) {
            return;
        }

        if (DB::table('order_items')->whereRaw('quantity <> FLOOR(quantity)')->exists()) {
            throw new RuntimeException('Fractional order quantities exist; resolve them before converting quantities to integers.');
        }

        Schema::table('order_items', function (Blueprint $table): void {
            $table->integer('quantity')->default(1)->change();
        });
    }
};
