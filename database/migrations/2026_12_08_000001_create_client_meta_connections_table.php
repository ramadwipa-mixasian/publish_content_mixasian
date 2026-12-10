<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('client_meta_connections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('facebook_page_id', 32);
            $table->string('facebook_page_name');
            $table->string('instagram_account_id', 32);
            $table->string('instagram_username');
            $table->text('access_token');
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('checked_at');
            $table->boolean('needs_reconnect')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('client_meta_connections');
    }
};
