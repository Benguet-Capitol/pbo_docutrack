<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Holiday Season look (App\Support\Season): false when the user turned it off under Profile; null = on
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'holiday_look')) {
            Schema::table('users', function (Blueprint $table) {
                $table->boolean('holiday_look')->nullable();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'holiday_look')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('holiday_look');
            });
        }
    }
};
