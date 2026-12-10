<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            $table->json('weekly_schedule')->nullable();
        });

        Schema::create('client_content_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 120);
            $table->string('format', 12);
            $table->string('status', 24)->default('draft');
            $table->json('platforms');
            $table->text('caption')->nullable();
            $table->string('link_label', 120)->nullable();
            $table->json('media');
            $table->json('cover')->nullable();
            $table->timestamp('proposed_at')->nullable();
            $table->timestamps();

            $table->unique(['client_id', 'proposed_at']);
            $table->index(['client_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('client_content_items');

        Schema::table('clients', function (Blueprint $table) {
            $table->dropColumn('weekly_schedule');
        });
    }
};
