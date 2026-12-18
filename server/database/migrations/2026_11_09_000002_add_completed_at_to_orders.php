<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('orders', 'completed_at')) {
            return;
        }

        Schema::table('orders', function (Blueprint $table) {
            $table->timestamp('completed_at')->nullable()->index();
        });

        DB::table('orders')
            ->whereIn('status', ['delivered', 'completed'])
            ->update(['completed_at' => DB::raw('COALESCE(updated_at, created_at)')]);
    }

    public function down(): void
    {
        if (Schema::hasColumn('orders', 'completed_at')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->dropColumn('completed_at');
            });
        }
    }
};
