<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('marketing_coupons', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('discount_type', 20);
            $table->decimal('discount_value', 10, 2);
            $table->decimal('minimum_order', 10, 2)->default(0);
            $table->unsignedInteger('usage_limit')->nullable();
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('marketing_flash_sales', function (Blueprint $table) {
            $table->id();
            $table->string('title', 160);
            $table->string('discount_label', 120);
            $table->json('product_ids');
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('marketing_messages', function (Blueprint $table) {
            $table->id();
            $table->string('channel', 12);
            $table->string('title', 160);
            $table->string('subject', 200)->nullable();
            $table->text('content');
            $table->string('status', 20)->default('draft');
            $table->timestamp('scheduled_at')->nullable();
            $table->timestamps();
        });

        Schema::create('affiliate_partners', function (Blueprint $table) {
            $table->id();
            $table->string('name', 160);
            $table->string('email')->index();
            $table->string('code', 40)->unique();
            $table->decimal('commission_rate', 5, 2)->default(5);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('affiliate_partners');
        Schema::dropIfExists('marketing_messages');
        Schema::dropIfExists('marketing_flash_sales');
        Schema::dropIfExists('marketing_coupons');
    }
};
