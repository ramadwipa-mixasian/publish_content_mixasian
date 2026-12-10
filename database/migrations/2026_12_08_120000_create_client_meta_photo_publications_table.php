<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('client_meta_photo_publications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->uuid('request_id');
            $table->text('image_url');
            $table->text('caption')->nullable();
            $table->string('facebook_page_id', 32);
            $table->string('instagram_account_id', 32);
            $table->string('facebook_status', 24);
            $table->string('instagram_status', 24);
            $table->string('facebook_post_id', 96)->nullable();
            $table->string('instagram_post_id', 96)->nullable();
            $table->timestamps();

            $table->unique(['client_id', 'request_id'], 'client_meta_photo_request_unique');
            $table->index(['client_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('client_meta_photo_publications');
    }
};
