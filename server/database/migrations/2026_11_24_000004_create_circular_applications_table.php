<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('circular_applications', function (Blueprint $table) {
            $table->id();
            $table->string('applicant_name', 255);
            $table->string('email', 255)->index();
            $table->string('phone', 32)->index();
            $table->string('nid_number', 17)->nullable();
            $table->date('date_of_birth')->nullable();
            $table->string('gender', 32)->nullable();
            $table->text('address')->nullable();
            $table->string('applied_position', 180);
            $table->string('education', 255);
            $table->unsignedSmallInteger('experience_years')->nullable();
            $table->text('skills')->nullable();
            $table->string('resume_url', 2048)->nullable();
            $table->text('cover_letter');
            $table->string('status', 24)->default('pending')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('circular_applications');
    }
};
