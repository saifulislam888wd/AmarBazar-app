<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employee_applications', function (Blueprint $table) {
            $table->string('office_layer_id', 64)->nullable()->index()->after('employee_type');
        });
    }

    public function down(): void
    {
        Schema::table('employee_applications', function (Blueprint $table) {
            $table->dropIndex(['office_layer_id']);
            $table->dropColumn('office_layer_id');
        });
    }
};
