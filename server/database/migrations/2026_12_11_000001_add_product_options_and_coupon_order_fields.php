<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('order_items') && Schema::hasTable('products')
            && Schema::hasColumn('order_items', 'product_id')
            && Schema::hasColumn('products', '_id')
            && Schema::getColumnType('order_items', 'product_id') !== 'string') {
            $hasProductForeignKey = collect(Schema::getForeignKeys('order_items'))
                ->contains(fn (array $foreignKey): bool => in_array('product_id', $foreignKey['columns'], true));
            if ($hasProductForeignKey) {
                Schema::table('order_items', function (Blueprint $table): void {
                    $table->dropForeign(['product_id']);
                });
            }

            DB::table('order_items')->whereNotNull('product_id')->orderBy('id')->chunkById(500, function ($items): void {
                foreach ($items as $item) {
                    $productId = DB::table('products')->where('id', $item->product_id)->value('_id');
                    DB::table('order_items')->where('id', $item->id)->update(['product_id' => $productId]);
                }
            });

            Schema::table('order_items', function (Blueprint $table): void {
                $table->string('product_id', 36)->nullable()->change();
            });
        }

        if (Schema::hasTable('product_inventory') && Schema::hasColumn('product_inventory', 'stock')) {
            Schema::table('product_inventory', function (Blueprint $table): void {
                $table->decimal('stock', 12, 3)->default(0)->change();
            });
        }

        if (Schema::hasTable('order_items')) {
            Schema::table('order_items', function (Blueprint $table): void {
                if (Schema::hasColumn('order_items', 'quantity')) {
                    $table->decimal('quantity', 12, 3)->default(1)->change();
                }
                if (! Schema::hasColumn('order_items', 'variant_id')) {
                    $table->string('variant_id', 100)->nullable();
                }
                if (! Schema::hasColumn('order_items', 'variant_label')) {
                    $table->string('variant_label', 120)->nullable();
                }
                if (! Schema::hasColumn('order_items', 'unit')) {
                    $table->string('unit', 24)->default('piece');
                }
            });
        }

        if (Schema::hasTable('orders')) {
            Schema::table('orders', function (Blueprint $table): void {
                if (! Schema::hasColumn('orders', 'coupon_code')) {
                    $table->string('coupon_code', 40)->nullable();
                }
                if (! Schema::hasColumn('orders', 'coupon_discount')) {
                    $table->decimal('coupon_discount', 12, 2)->default(0);
                }
                if (! Schema::hasColumn('orders', 'tax_amount')) {
                    $table->decimal('tax_amount', 12, 2)->default(0);
                }
            });
        }

        if (Schema::hasTable('marketing_coupons') && ! Schema::hasColumn('marketing_coupons', 'usage_count')) {
            Schema::table('marketing_coupons', function (Blueprint $table): void {
                $table->unsignedInteger('usage_count')->default(0);
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('order_items') && Schema::hasTable('products')
            && Schema::hasColumn('order_items', 'product_id')
            && Schema::getColumnType('order_items', 'product_id') === 'string') {
            DB::table('order_items')->whereNotNull('product_id')->orderBy('id')->chunkById(500, function ($items): void {
                foreach ($items as $item) {
                    $productId = DB::table('products')->where('_id', $item->product_id)->value('id');
                    DB::table('order_items')->where('id', $item->id)->update(['product_id' => $productId]);
                }
            });

            Schema::table('order_items', function (Blueprint $table): void {
                $table->unsignedBigInteger('product_id')->nullable()->change();
                $table->foreign('product_id')->references('id')->on('products')->nullOnDelete();
            });
        }

        if (Schema::hasTable('marketing_coupons') && Schema::hasColumn('marketing_coupons', 'usage_count')) {
            Schema::table('marketing_coupons', function (Blueprint $table): void {
                $table->dropColumn('usage_count');
            });
        }

        if (Schema::hasTable('orders')) {
            $columns = array_filter(['coupon_code', 'coupon_discount', 'tax_amount'], fn ($column) => Schema::hasColumn('orders', $column));
            if ($columns) {
                Schema::table('orders', function (Blueprint $table) use ($columns): void {
                    $table->dropColumn($columns);
                });
            }
        }

        if (Schema::hasTable('order_items')) {
            $columns = array_filter(['variant_id', 'variant_label', 'unit'], fn ($column) => Schema::hasColumn('order_items', $column));
            if ($columns) {
                Schema::table('order_items', function (Blueprint $table) use ($columns): void {
                    $table->dropColumn($columns);
                });
            }
            if (Schema::hasColumn('order_items', 'quantity')) {
                Schema::table('order_items', function (Blueprint $table): void {
                    $table->integer('quantity')->default(1)->change();
                });
            }
        }

        if (Schema::hasTable('product_inventory') && Schema::hasColumn('product_inventory', 'stock')) {
            Schema::table('product_inventory', function (Blueprint $table): void {
                $table->integer('stock')->default(0)->change();
            });
        }
    }
};
