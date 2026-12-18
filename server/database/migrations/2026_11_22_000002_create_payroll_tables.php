<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('salary_structures', function (Blueprint $table) {
            $table->id(); $table->string('name'); $table->string('employee_type', 30)->nullable();
            $table->decimal('base_salary', 12, 2)->default(0); $table->date('effective_from');
            $table->boolean('is_active')->default(true); $table->timestamps();
        });
        Schema::create('employee_salaries', function (Blueprint $table) {
            $table->id(); $table->foreignId('employee_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('salary_structure_id')->constrained('salary_structures')->cascadeOnDelete();
            $table->decimal('base_salary', 12, 2)->nullable(); $table->date('effective_from');
            $table->boolean('is_active')->default(true); $table->timestamps();
            $table->unique(['employee_id', 'salary_structure_id']);
        });
        Schema::create('commission_rules', function (Blueprint $table) {
            $table->id(); $table->string('name'); $table->string('employee_type', 30)->nullable();
            $table->decimal('rate_percent', 7, 3)->default(0); $table->boolean('is_active')->default(true); $table->timestamps();
        });
        Schema::create('payroll_adjustments', function (Blueprint $table) {
            $table->id(); $table->foreignId('employee_id')->constrained('users')->cascadeOnDelete();
            $table->string('type', 20); $table->string('label'); $table->decimal('amount', 12, 2);
            $table->date('period'); $table->string('status', 20)->default('pending'); $table->text('note')->nullable(); $table->timestamps();
            $table->index(['period', 'type', 'status']);
        });
        Schema::create('payroll_runs', function (Blueprint $table) {
            $table->id(); $table->date('period')->unique(); $table->string('status', 20)->default('processed');
            $table->foreignId('processed_by')->nullable()->constrained('users')->nullOnDelete(); $table->timestamps();
        });
        Schema::create('payroll_items', function (Blueprint $table) {
            $table->id(); $table->foreignId('payroll_run_id')->constrained('payroll_runs')->cascadeOnDelete();
            $table->foreignId('employee_id')->constrained('users')->cascadeOnDelete();
            $table->decimal('base_salary', 12, 2)->default(0); $table->decimal('commission', 12, 2)->default(0);
            $table->decimal('bonus', 12, 2)->default(0); $table->decimal('allowance', 12, 2)->default(0);
            $table->decimal('deductions', 12, 2)->default(0); $table->decimal('net_pay', 12, 2)->default(0);
            $table->string('payment_status', 20)->default('unpaid'); $table->timestamp('paid_at')->nullable(); $table->timestamps();
            $table->unique(['payroll_run_id', 'employee_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payroll_items'); Schema::dropIfExists('payroll_runs');
        Schema::dropIfExists('payroll_adjustments'); Schema::dropIfExists('commission_rules');
        Schema::dropIfExists('employee_salaries'); Schema::dropIfExists('salary_structures');
    }
};
