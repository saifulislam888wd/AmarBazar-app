<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_pages', function (Blueprint $table) {
            $table->id();
            $table->string('title', 180);
            $table->string('slug', 180)->unique();
            $table->longText('content')->nullable();
            $table->string('meta_description', 320)->nullable();
            $table->string('status', 20)->default('draft')->index();
            $table->timestamps();
        });

        Schema::create('cms_blog_posts', function (Blueprint $table) {
            $table->id();
            $table->string('title', 180);
            $table->string('slug', 180)->unique();
            $table->text('excerpt')->nullable();
            $table->longText('content')->nullable();
            $table->string('cover_image', 2048)->nullable();
            $table->string('status', 20)->default('draft')->index();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
        });

        Schema::create('media_assets', function (Blueprint $table) {
            $table->id();
            $table->string('name', 180);
            $table->string('url', 2048);
            $table->string('alt_text', 240)->nullable();
            $table->string('media_type', 16)->default('image');
            $table->timestamps();
        });

        Schema::create('theme_settings', function (Blueprint $table) {
            $table->id();
            $table->string('brand_name', 120)->default('AmarBazar');
            $table->string('primary_color', 7)->default('#f97316');
            $table->string('accent_color', 7)->default('#0f172a');
            $table->string('logo_url', 2048)->nullable();
            $table->string('announcement', 320)->nullable();
            $table->string('homepage_layout', 24)->default('standard');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('theme_settings');
        Schema::dropIfExists('media_assets');
        Schema::dropIfExists('cms_blog_posts');
        Schema::dropIfExists('cms_pages');
    }
};
