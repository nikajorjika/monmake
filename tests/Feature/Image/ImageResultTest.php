<?php

use App\Enums\ActionType;
use App\Enums\GenerationStatus;
use App\Models\ImageGeneration;
use App\Models\User;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('private');
});

function makeCompletedGeneration(User $user, string $content = 'fake image bytes'): ImageGeneration
{
    $processedPath = "images/processed/{$user->id}/result.jpg";
    Storage::disk('private')->put($processedPath, $content);

    return ImageGeneration::create([
        'user_id' => $user->id,
        'original_path' => "images/originals/{$user->id}/source.jpg",
        'processed_path' => $processedPath,
        'action_type' => ActionType::Enhance,
        'status' => GenerationStatus::Completed,
        'credits_used' => 1,
        'attempts' => 1,
    ]);
}

it('streams the processed file for the owner', function () {
    $user = User::factory()->create();
    $content = 'fake processed image bytes';
    $generation = makeCompletedGeneration($user, $content);

    $this->actingAs($user)
        ->get("/image/{$generation->id}/result")
        ->assertOk()
        ->assertHeader('Content-Type', 'image/jpeg')
        ->assertStreamedContent($content);
});

it('returns 403 when the generation belongs to a different user', function () {
    $owner = User::factory()->create();
    $other = User::factory()->create();
    $generation = makeCompletedGeneration($owner);

    $this->actingAs($other)
        ->get("/image/{$generation->id}/result")
        ->assertStatus(403);
});

it('returns 401 for unauthenticated requests', function () {
    $user = User::factory()->create();
    $generation = makeCompletedGeneration($user);

    $this->getJson("/image/{$generation->id}/result")
        ->assertStatus(401);
});

it('returns 404 when the generation is not yet completed', function () {
    $user = User::factory()->create();

    $generation = ImageGeneration::create([
        'user_id' => $user->id,
        'original_path' => "images/originals/{$user->id}/source.jpg",
        'action_type' => ActionType::Enhance,
        'status' => GenerationStatus::Pending,
        'credits_used' => 1,
        'attempts' => 0,
    ]);

    $this->actingAs($user)
        ->get("/image/{$generation->id}/result")
        ->assertStatus(404);
});

it('returns 404 when completed but processed_path is null', function () {
    $user = User::factory()->create();

    $generation = ImageGeneration::create([
        'user_id' => $user->id,
        'original_path' => "images/originals/{$user->id}/source.jpg",
        'action_type' => ActionType::Enhance,
        'status' => GenerationStatus::Completed,
        'credits_used' => 1,
        'attempts' => 1,
    ]);

    $this->actingAs($user)
        ->get("/image/{$generation->id}/result")
        ->assertStatus(404);
});
