<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->index(['is_active', 'category_id', 'created_at'], 'products_catalog_query_index');
            $table->index(['is_active', 'created_at'], 'products_active_created_index');
        });
        Schema::table('categories', function (Blueprint $table) {
            $table->index(['is_active', 'name'], 'categories_active_name_index');
        });
        Schema::table('brands', function (Blueprint $table) {
            $table->index(['is_active', 'name'], 'brands_active_name_index');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex('products_catalog_query_index');
            $table->dropIndex('products_active_created_index');
        });
        Schema::table('categories', function (Blueprint $table) {
            $table->dropIndex('categories_active_name_index');
        });
        Schema::table('brands', function (Blueprint $table) {
            $table->dropIndex('brands_active_name_index');
        });
    }
};
