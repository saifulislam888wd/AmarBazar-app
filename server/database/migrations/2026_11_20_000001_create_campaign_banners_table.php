<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaign_banners', function (Blueprint $table) {
            $table->id();
            $table->string('title', 160);
            $table->text('notice')->nullable();
            $table->string('discount_text', 160)->nullable();
            $table->string('image_url', 2048);
            $table->string('button_text', 60)->nullable();
            $table->string('action_link', 500)->nullable();
            $table->boolean('is_active')->default(false)->index();
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_banners');
    }
};
