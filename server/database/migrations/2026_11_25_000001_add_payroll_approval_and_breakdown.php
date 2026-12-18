<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('payroll_runs', function (Blueprint $table) {
            $table->foreignId('verified_by')->nullable()->after('processed_by')->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable()->after('verified_by');
            $table->foreignId('approved_by')->nullable()->after('verified_at')->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable()->after('approved_by');
        });

        Schema::table('payroll_items', function (Blueprint $table) {
            $table->decimal('overtime', 12, 2)->default(0)->after('allowance');
            $table->decimal('absent_deduction', 12, 2)->default(0)->after('overtime');
            $table->decimal('unpaid_leave_deduction', 12, 2)->default(0)->after('absent_deduction');
            $table->decimal('salary_advance', 12, 2)->default(0)->after('unpaid_leave_deduction');
            $table->decimal('loan_installment', 12, 2)->default(0)->after('salary_advance');
            $table->decimal('tax_deduction', 12, 2)->default(0)->after('loan_installment');
            $table->decimal('other_deduction', 12, 2)->default(0)->after('tax_deduction');
            $table->decimal('total_earnings', 12, 2)->default(0)->after('other_deduction');
        });

        DB::table('payroll_items')->where(function ($query) {
            $query->where('deductions', '>', 0)
                ->orWhere('base_salary', '>', 0)
                ->orWhere('commission', '>', 0)
                ->orWhere('bonus', '>', 0)
                ->orWhere('allowance', '>', 0);
        })->update([
            'other_deduction' => DB::raw('deductions'),
            'total_earnings' => DB::raw('base_salary + commission + bonus + allowance'),
        ]);
    }

    public function down(): void
    {
        Schema::table('payroll_items', function (Blueprint $table) {
            $table->dropColumn([
                'overtime',
                'absent_deduction',
                'unpaid_leave_deduction',
                'salary_advance',
                'loan_installment',
                'tax_deduction',
                'other_deduction',
                'total_earnings',
            ]);
        });

        Schema::table('payroll_runs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('verified_by');
            $table->dropColumn(['verified_at']);
            $table->dropConstrainedForeignId('approved_by');
            $table->dropColumn(['approved_at']);
        });
    }
};
