<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shipping_zones', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('city', 120);
            $table->string('area', 160)->nullable();
            $table->decimal('delivery_fee', 10, 2)->default(0);
            $table->unsignedSmallInteger('estimated_days')->default(2);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('courier_connections', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 80)->unique();
            $table->string('base_url', 2048)->nullable();
            $table->string('environment', 20)->default('sandbox');
            $table->text('api_key')->nullable();
            $table->text('api_secret')->nullable();
            $table->boolean('is_active')->default(false)->index();
            $table->timestamps();
        });

        Schema::create('delivery_agents', function (Blueprint $table) {
            $table->id();
            $table->string('name', 160);
            $table->string('phone', 32)->index();
            $table->string('email')->nullable();
            $table->string('vehicle_type', 40)->nullable();
            $table->json('zone_ids')->nullable();
            $table->string('status', 24)->default('available')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('delivery_agents');
        Schema::dropIfExists('courier_connections');
        Schema::dropIfExists('shipping_zones');
    }
};
