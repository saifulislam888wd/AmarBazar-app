<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('wishlists')) {
            Schema::create('wishlists', function (Blueprint $table) {
                $table->id();
                $table->string('session_id')->unique();
                $table->json('product_ids')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('conversations')) {
            Schema::create('conversations', function (Blueprint $table) {
                $table->string('_id', 36)->primary();
                $table->unsignedBigInteger('customer_id');
                $table->string('title')->nullable();
                $table->json('messages')->nullable();
                $table->timestamp('last_message_at')->nullable();
                $table->timestamps();
                $table->index('customer_id');
            });
        }

        if (! Schema::hasTable('gift_offers')) {
            Schema::create('gift_offers', function (Blueprint $table) {
                $table->string('_id', 36)->primary();
                $table->string('title');
                $table->text('description')->nullable();
                $table->json('specifications')->nullable();
                $table->decimal('price', 12, 2)->default(0);
                $table->integer('stock')->default(0);
                $table->string('image')->nullable();
                $table->json('gallery')->nullable();
                $table->boolean('is_active')->default(true);
                $table->integer('sort_order')->default(0);
                $table->json('reviews')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('admin_sidebar_items')) {
            Schema::create('admin_sidebar_items', function (Blueprint $table) {
                $table->string('_id', 36)->primary();
                $table->string('name');
                $table->string('icon')->nullable();
                $table->string('parent_id', 36)->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('product_stock_notifications')) {
            Schema::create('product_stock_notifications', function (Blueprint $table) {
                $table->string('_id', 36)->primary();
                $table->string('product_id', 36);
                $table->string('product_name')->nullable();
                $table->integer('stock')->default(0);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('product_review_notifications')) {
            Schema::create('product_review_notifications', function (Blueprint $table) {
                $table->string('_id', 36)->primary();
                $table->string('review_id')->nullable();
                $table->string('product_id', 36);
                $table->string('product_name')->nullable();
                $table->string('customer_name')->nullable();
                $table->text('comment')->nullable();
                $table->timestamp('review_created_at')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        foreach ([
            'product_review_notifications',
            'product_stock_notifications',
            'admin_sidebar_items',
            'gift_offers',
            'conversations',
            'wishlists',
        ] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
