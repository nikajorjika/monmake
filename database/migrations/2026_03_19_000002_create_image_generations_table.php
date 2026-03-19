<?php

use App\Enums\ActionType;
use App\Enums\GenerationStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('image_generations', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('original_path');
            $table->string('processed_path')->nullable();
            $table->string('action_type')->nullable();
            $table->string('status')->default(GenerationStatus::Pending->value);
            $table->text('error_message')->nullable();
            $table->unsignedInteger('credits_used')->default(0);
            $table->unsignedSmallInteger('attempts')->default(0);
            $table->timestamps();

            $table->index('user_id');
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('image_generations');
    }
};
