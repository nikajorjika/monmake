<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('image_generations', function (Blueprint $table) {
            $table->string('tool_type')->nullable()->after('action_type');
            $table->unsignedInteger('variant_count')->default(1)->after('tool_type');
            $table->json('metadata')->nullable()->after('variant_count');
        });
    }

    public function down(): void
    {
        Schema::table('image_generations', function (Blueprint $table) {
            $table->dropColumn(['tool_type', 'variant_count', 'metadata']);
        });
    }
};
