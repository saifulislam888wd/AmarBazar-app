<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->index(['status', 'completed_at'], 'orders_status_completed_at_financial_idx');
            $table->index(['status', 'created_at'], 'orders_status_created_at_financial_idx');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex('orders_status_completed_at_financial_idx');
            $table->dropIndex('orders_status_created_at_financial_idx');
        });
    }
};
