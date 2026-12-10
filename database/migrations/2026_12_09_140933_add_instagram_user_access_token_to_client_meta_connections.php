<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('client_meta_connections', function (Blueprint $table) {
            $table->text('instagram_user_access_token')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('client_meta_connections', function (Blueprint $table) {
            $table->dropColumn('instagram_user_access_token');
        });
    }
};
