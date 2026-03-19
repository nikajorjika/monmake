<?php

use App\Enums\ActionType;
use App\Enums\GenerationStatus;
use App\Models\ImageGeneration;
use App\Models\User;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('private');
});

function makeGenerationWithStatus(User $user, GenerationStatus $status, ?string $processedPath = null): ImageGeneration
{
    return ImageGeneration::create([
        'user_id' => $user->id,
        'original_path' => "images/originals/{$user->id}/test.jpg",
        'action_type' => ActionType::Enhance,
        'status' => $status,
        'credits_used' => 1,
        'attempts' => 0,
        'processed_path' => $processedPath,
    ]);
}

it('returns status and null processed_path while pending', function () {
    $user = User::factory()->create();
    $generation = makeGenerationWithStatus($user, GenerationStatus::Pending);

    $this->actingAs($user)
        ->getJson("/image/{$generation->id}/status")
        ->assertOk()
        ->assertJson(['status' => 'pending', 'processed_path' => null]);
});

it('returns status and null processed_path while processing', function () {
    $user = User::factory()->create();
    $generation = makeGenerationWithStatus($user, GenerationStatus::Processing);

    $this->actingAs($user)
        ->getJson("/image/{$generation->id}/status")
        ->assertOk()
        ->assertJson(['status' => 'processing', 'processed_path' => null]);
});

it('returns completed status and processed_path when done', function () {
    $user = User::factory()->create();
    $processedPath = "images/processed/{$user->id}/result.jpg";
    $generation = makeGenerationWithStatus($user, GenerationStatus::Completed, $processedPath);

    $this->actingAs($user)
        ->getJson("/image/{$generation->id}/status")
        ->assertOk()
        ->assertJson(['status' => 'completed', 'processed_path' => $processedPath]);
});

it('returns failed status when the job failed', function () {
    $user = User::factory()->create();
    $generation = makeGenerationWithStatus($user, GenerationStatus::Failed);

    $this->actingAs($user)
        ->getJson("/image/{$generation->id}/status")
        ->assertOk()
        ->assertJson(['status' => 'failed']);
});

it('returns 403 when the generation belongs to a different user', function () {
    $owner = User::factory()->create();
    $other = User::factory()->create();
    $generation = makeGenerationWithStatus($owner, GenerationStatus::Pending);

    $this->actingAs($other)
        ->getJson("/image/{$generation->id}/status")
        ->assertStatus(403);
});

it('returns 401 for unauthenticated requests', function () {
    $user = User::factory()->create();
    $generation = makeGenerationWithStatus($user, GenerationStatus::Pending);

    $this->getJson("/image/{$generation->id}/status")
        ->assertStatus(401);
});

it('returns only status and processed_path fields', function () {
    $user = User::factory()->create();
    $generation = makeGenerationWithStatus($user, GenerationStatus::Pending);

    $response = $this->actingAs($user)
        ->getJson("/image/{$generation->id}/status");

    $response->assertOk()
        ->assertJsonStructure(['status', 'processed_path'])
        ->assertJsonMissingPath('original_path')
        ->assertJsonMissingPath('error_message')
        ->assertJsonMissingPath('user_id');
});
