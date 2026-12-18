<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (! Schema::hasColumn('products', 'status')) {
                $table->string('status', 20)->default('published')->index();
            }
            if (! Schema::hasColumn('products', 'is_featured')) {
                $table->boolean('is_featured')->default(false);
            }
            if (! Schema::hasColumn('products', 'tax_percentage')) {
                $table->decimal('tax_percentage', 5, 2)->default(0);
            }
            if (! Schema::hasColumn('products', 'low_stock_alert')) {
                $table->integer('low_stock_alert')->default(0);
            }
            if (! Schema::hasColumn('products', 'tags')) {
                $table->json('tags')->nullable();
            }
            if (! Schema::hasColumn('products', 'seo_title')) {
                $table->string('seo_title', 255)->nullable();
            }
            if (! Schema::hasColumn('products', 'seo_description')) {
                $table->string('seo_description', 500)->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            foreach ([
                'status',
                'is_featured',
                'tax_percentage',
                'low_stock_alert',
                'tags',
                'seo_title',
                'seo_description',
            ] as $column) {
                if (Schema::hasColumn('products', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
