<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('theme_settings', function (Blueprint $table) {
            $table->string('customer_audio_path', 2048)->nullable();
            $table->string('customer_audio_filename', 255)->nullable();
            $table->boolean('customer_audio_active')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('theme_settings', function (Blueprint $table) {
            $table->dropColumn([
                'customer_audio_path',
                'customer_audio_filename',
                'customer_audio_active',
            ]);
        });
    }
};
