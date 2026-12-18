<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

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

        if (! Schema::hasTable('products')) {
            return;
        }

        $hasAssignee = Schema::hasColumn('products', 'assigned_employee_id');

        DB::table('products')->orderBy('id')->chunk(500, function ($products) use ($hasAssignee): void {
            foreach ($products as $product) {
                DB::table('product_inventory')->updateOrInsert(
                    ['product_id' => (string) $product->id],
                    [
                        'stock' => $product->stock ?? 0,
                        'assigned_employee_id' => $hasAssignee ? $product->assigned_employee_id : null,
                        'created_at' => $product->created_at,
                        'updated_at' => $product->updated_at,
                    ]
                );
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_inventory');
    }
};
