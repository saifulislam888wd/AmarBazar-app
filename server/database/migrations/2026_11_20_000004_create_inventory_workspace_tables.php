<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('warehouses', function (Blueprint $table) {
            $table->id();
            $table->string('name', 160);
            $table->string('city', 120);
            $table->text('address')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('inventory_suppliers', function (Blueprint $table) {
            $table->id();
            $table->string('name', 160);
            $table->string('company', 160)->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 32)->nullable()->index();
            $table->text('address')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('warehouse_product_stock', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained()->cascadeOnDelete();
            $table->string('product_id', 64);
            $table->unsignedInteger('quantity')->default(0);
            $table->timestamps();
            $table->unique(['warehouse_id', 'product_id']);
        });

        Schema::create('inventory_purchase_orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 40)->unique();
            $table->foreignId('supplier_id')->constrained('inventory_suppliers');
            $table->foreignId('warehouse_id')->constrained();
            $table->string('product_id', 64);
            $table->string('product_name', 255);
            $table->unsignedInteger('quantity');
            $table->decimal('unit_cost', 12, 2)->default(0);
            $table->string('status', 20)->default('ordered')->index();
            $table->text('notes')->nullable();
            $table->timestamp('received_at')->nullable();
            $table->timestamps();
        });

        Schema::create('inventory_stock_transfers', function (Blueprint $table) {
            $table->id();
            $table->string('product_id', 64);
            $table->string('product_name', 255);
            $table->foreignId('from_warehouse_id')->constrained('warehouses');
            $table->foreignId('to_warehouse_id')->constrained('warehouses');
            $table->unsignedInteger('quantity');
            $table->string('status', 20)->default('completed');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inventory_stock_transfers');
        Schema::dropIfExists('inventory_purchase_orders');
        Schema::dropIfExists('warehouse_product_stock');
        Schema::dropIfExists('inventory_suppliers');
        Schema::dropIfExists('warehouses');
    }
};
