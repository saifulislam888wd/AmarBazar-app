<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('product_inventory')) {
            Schema::create('product_inventory', function (Blueprint $table) {
                $table->id();
                $table->string('product_id')->unique();
                $table->integer('stock')->default(0);
                $table->foreignId('assigned_employee_id')->nullable()
                    ->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        foreach (['categories', 'brands', 'products'] as $table) {
            if (Schema::hasTable($table) && ! Schema::hasColumn($table, '_id')) {
                Schema::table($table, function (Blueprint $columns) {
                    $columns->string('_id', 36)->nullable()->unique()->after('id');
                });

                DB::table($table)->orderBy('id')->get()->each(function ($row) use ($table) {
                    DB::table($table)->where('id', $row->id)->update(['_id' => (string) Str::uuid()]);
                });
            }
        }

        if (Schema::hasTable('categories')) {
            Schema::table('categories', function (Blueprint $table) {
                if (! Schema::hasColumn('categories', 'parent_id')) {
                    $table->string('parent_id', 36)->nullable();
                }
                if (! Schema::hasColumn('categories', 'icon')) {
                    $table->string('icon')->nullable();
                }
                if (! Schema::hasColumn('categories', 'background_image')) {
                    $table->string('background_image')->nullable();
                }
                if (! Schema::hasColumn('categories', 'sort_order')) {
                    $table->integer('sort_order')->default(0);
                }
            });
        }

        if (Schema::hasTable('products')) {
            Schema::table('products', function (Blueprint $table) {
                foreach ([
                    'cost_price' => 'decimal',
                    'profit_type' => 'string',
                    'profit_value' => 'decimal',
                    'discount_amount' => 'decimal',
                    'discount_percentage' => 'decimal',
                    'attributes' => 'json',
                    'reviews' => 'json',
                ] as $column => $type) {
                    if (! Schema::hasColumn('products', $column)) {
                        match ($type) {
                            'decimal' => $table->decimal($column, 12, 2)->nullable(),
                            'string' => $table->string($column)->nullable(),
                            'json' => $table->json($column)->nullable(),
                        };
                    }
                }
            });

            foreach (DB::table('products')->get(['id', 'category_id', 'brand_id']) as $product) {
                $categoryId = $product->category_id
                    ? DB::table('categories')->where('id', $product->category_id)->value('_id')
                    : null;
                $brandId = $product->brand_id
                    ? DB::table('brands')->where('id', $product->brand_id)->value('_id')
                    : null;
                DB::table('products')->where('id', $product->id)->update([
                    'category_id' => $categoryId,
                    'brand_id' => $brandId,
                ]);
            }

            Schema::table('products', function (Blueprint $table) {
                $table->dropForeign(['category_id']);
                $table->dropForeign(['brand_id']);
                $table->string('category_id', 36)->nullable()->change();
                $table->string('brand_id', 36)->nullable()->change();
            });
        }

        if (Schema::hasTable('products') && Schema::hasTable('product_inventory')) {
            foreach (DB::table('products')->orderBy('id')->get() as $row) {
                DB::table('product_inventory')->updateOrInsert(
                    ['product_id' => (string) $row->_id],
                    [
                        'stock' => $row->stock,
                        'assigned_employee_id' => null,
                        'created_at' => $row->created_at,
                        'updated_at' => $row->updated_at,
                    ]
                );
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('product_inventory');
    }
};
