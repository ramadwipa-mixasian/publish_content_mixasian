<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('client_meta_photo_publications', function (Blueprint $table) {
            $table->text('image_url')->nullable()->change();
        });
    }

    public function down(): void
    {
        DB::table('client_meta_photo_publications')
            ->whereNull('image_url')
            ->update(['image_url' => Crypt::encryptString('')]);

        Schema::table('client_meta_photo_publications', function (Blueprint $table) {
            $table->text('image_url')->nullable(false)->change();
        });
    }
};
