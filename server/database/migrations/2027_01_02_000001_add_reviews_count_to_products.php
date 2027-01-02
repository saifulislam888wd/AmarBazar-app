<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('products', 'reviews_count')) {
            Schema::table('products', function (Blueprint $table) {
                $table->unsignedInteger('reviews_count')->default(0);
            });
        }

        DB::table('products')
            ->select(['id', 'reviews'])
            ->orderBy('id')
            ->chunkById(500, function ($products): void {
                foreach ($products as $product) {
                    $reviews = is_string($product->reviews)
                        ? json_decode($product->reviews, true)
                        : $product->reviews;

                    DB::table('products')
                        ->where('id', $product->id)
                        ->update(['reviews_count' => is_array($reviews) ? count($reviews) : 0]);
                }
            });
    }

    public function down(): void
    {
        if (Schema::hasColumn('products', 'reviews_count')) {
            Schema::table('products', function (Blueprint $table) {
                $table->dropColumn('reviews_count');
            });
        }
    }
};
