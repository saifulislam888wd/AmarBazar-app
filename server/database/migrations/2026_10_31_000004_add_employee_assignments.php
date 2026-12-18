<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('employee_type')->nullable()->index();
        });

        DB::table('users')
            ->where('role', 'employee')
            ->whereNull('employee_type')
            ->update(['employee_type' => 'both']);

        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('assigned_employee_id')->nullable()->after('user_id')
                ->constrained('users')->nullOnDelete();
        });

        Schema::table('products', function (Blueprint $table) {
            $table->foreignId('assigned_employee_id')->nullable()->after('brand_id')
                ->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropConstrainedForeignId('assigned_employee_id');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('assigned_employee_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['employee_type']);
            $table->dropColumn('employee_type');
        });
    }
};
