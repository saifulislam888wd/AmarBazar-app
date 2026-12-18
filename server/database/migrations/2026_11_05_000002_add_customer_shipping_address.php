<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('phone', 32)->nullable();
            $table->json('shipping_address')->nullable();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->string('shipping_city', 255)->nullable();
            $table->string('payment_method', 32)->default('COD');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['shipping_city', 'payment_method']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['phone', 'shipping_address']);
        });
    }
};
