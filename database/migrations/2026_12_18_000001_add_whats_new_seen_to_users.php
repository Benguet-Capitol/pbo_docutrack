<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * "What's new": the last release notes each user has seen (resources/js/whatsNew.ts), so they show once per update
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'whats_new_seen')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('whats_new_seen', 20)->nullable();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'whats_new_seen')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('whats_new_seen');
            });
        }
    }
};
