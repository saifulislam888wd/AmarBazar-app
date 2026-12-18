<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customer_audio_announcements', function (Blueprint $table) {
            $table->id();
            $table->string('file_path', 2048);
            $table->string('filename', 255);
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        if (Schema::hasTable('theme_settings')) {
            foreach (DB::table('theme_settings')->whereNotNull('customer_audio_path')->get() as $settings) {
                DB::table('customer_audio_announcements')->insert([
                    'file_path' => $settings->customer_audio_path,
                    'filename' => $settings->customer_audio_filename ?: basename($settings->customer_audio_path),
                    'is_active' => (bool) $settings->customer_audio_active,
                    'sort_order' => 0,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('customer_audio_announcements');
    }
};
