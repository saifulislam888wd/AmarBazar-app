<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('products') && Schema::hasColumn('products', 'attributes')) {
            DB::table('products')
                ->select('id', 'attributes')
                ->whereNotNull('attributes')
                ->orderBy('id')
                ->chunkById(500, function ($products): void {
                    foreach ($products as $product) {
                        $attributes = json_decode($product->attributes, true, 512, JSON_THROW_ON_ERROR);
                        if (! is_array($attributes)) {
                            throw new RuntimeException('Product attributes are invalid JSON data.');
                        }

                        $variants = $attributes['colorVariants'] ?? [];
                        if (! is_array($variants)) {
                            throw new RuntimeException('Product color variants are invalid data.');
                        }

                        foreach ($variants as $variant) {
                            if (! is_array($variant)) {
                                throw new RuntimeException('Product color variant is invalid data.');
                            }
                            if (! isset($variant['stock'])) {
                                continue;
                            }
                            $stock = (float) $variant['stock'];
                            if (! is_finite($stock) || $stock < 0 || floor($stock) !== $stock) {
                                throw new RuntimeException('Color variant stock has fractional or invalid values; resolve them before converting stock to integers.');
                            }
                        }
                    }
                });
        }

        if (Schema::hasTable('product_inventory') && Schema::hasColumn('product_inventory', 'stock')) {
            if (DB::table('product_inventory')->whereRaw('stock <> FLOOR(stock)')->exists()) {
                throw new RuntimeException('Product stock has fractional values; resolve them before converting stock to integers.');
            }

            Schema::table('product_inventory', function (Blueprint $table): void {
                $table->integer('stock')->default(0)->change();
            });
        }

        if (Schema::hasTable('order_items') && Schema::hasColumn('order_items', 'quantity')) {
            if (DB::table('order_items')->whereRaw('quantity <> FLOOR(quantity)')->exists()) {
                throw new RuntimeException('Order items contain fractional quantities; resolve them before converting quantities to integers.');
            }

            Schema::table('order_items', function (Blueprint $table): void {
                $table->integer('quantity')->default(1)->change();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('order_items') && Schema::hasColumn('order_items', 'quantity')) {
            Schema::table('order_items', function (Blueprint $table): void {
                $table->decimal('quantity', 12, 3)->default(1)->change();
            });
        }

        if (Schema::hasTable('product_inventory') && Schema::hasColumn('product_inventory', 'stock')) {
            Schema::table('product_inventory', function (Blueprint $table): void {
                $table->decimal('stock', 12, 3)->default(0)->change();
            });
        }
    }
};
