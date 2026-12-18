<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('salary_structures', function (Blueprint $table) {
            $table->string('office_layer_id', 64)->nullable()->index();
            $table->foreignId('employee_position_id')
                ->nullable()
                ->constrained('employee_positions')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('salary_structures', function (Blueprint $table) {
            $table->dropForeign(['employee_position_id']);
            $table->dropColumn(['office_layer_id', 'employee_position_id']);
        });
    }
};
