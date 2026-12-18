<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_workspace_records', function (Blueprint $table) {
            $table->id();
            $table->string('module_key', 100)->index();
            $table->string('title', 180);
            $table->unsignedBigInteger('employee_id')->nullable()->index();
            $table->string('status', 40)->default('open')->index();
            $table->date('event_date')->nullable();
            $table->text('details')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_workspace_records');
    }
};
