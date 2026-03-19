<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('image_generation_variants', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('image_generation_id');
            $table->string('processed_path');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamp('created_at')->useCurrent();

            $table->foreign('image_generation_id')
                ->references('id')
                ->on('image_generations')
                ->cascadeOnDelete();

            $table->index('image_generation_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('image_generation_variants');
    }
};
