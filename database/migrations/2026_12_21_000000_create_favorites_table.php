<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Favorites (the star in the top bar): pages (their address, search included) and records each user starred.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('favorites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('kind', 10)->default('page'); // page | record
            $table->string('url', 1000);
            $table->string('label');
            $table->string('icon', 40)->nullable();
            $table->char('fingerprint', 40);
            $table->timestamp('created_at')->nullable();
            $table->unique(['user_id', 'fingerprint']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('favorites');
    }
};
