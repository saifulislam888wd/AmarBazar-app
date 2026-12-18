<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('financial_tax_rules', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('jurisdiction', 160)->nullable();
            $table->string('tax_type', 20);
            $table->decimal('rate', 10, 2);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('payment_gateway_settings', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 100)->unique();
            $table->string('merchant_id', 160)->nullable();
            $table->string('environment', 20)->default('sandbox');
            $table->string('public_key', 1000)->nullable();
            $table->text('secret_key')->nullable();
            $table->boolean('is_active')->default(false)->index();
            $table->timestamps();
        });

        Schema::create('payout_records', function (Blueprint $table) {
            $table->id();
            $table->string('payee_name', 160);
            $table->string('payee_type', 20);
            $table->string('reference', 120)->nullable();
            $table->decimal('amount', 12, 2);
            $table->date('payout_date');
            $table->string('status', 20)->default('pending')->index();
            $table->text('note')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payout_records');
        Schema::dropIfExists('payment_gateway_settings');
        Schema::dropIfExists('financial_tax_rules');
    }
};
