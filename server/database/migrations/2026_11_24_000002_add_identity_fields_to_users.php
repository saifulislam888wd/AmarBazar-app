<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('nid_number', 17)->nullable()->unique()->after('name');
            $table->date('date_of_birth')->nullable()->after('nid_number');
            $table->text('address')->nullable()->after('date_of_birth');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['nid_number']);
            $table->dropColumn(['nid_number', 'date_of_birth', 'address']);
        });
    }
};
