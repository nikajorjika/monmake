<?php

use App\Models\ImageGeneration;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('private');
});

it('stores the image and returns a generation id for authenticated users', function () {
    $user = User::factory()->create();
    $file = UploadedFile::fake()->image('photo.jpg', 800, 600);

    $response = $this->actingAs($user)
        ->postJson('/image', ['image' => $file]);

    $response->assertStatus(201)
        ->assertJsonStructure(['generation_id']);

    $generationId = $response->json('generation_id');
    $generation = ImageGeneration::find($generationId);

    expect($generation)->not->toBeNull()
        ->and($generation->user_id)->toBe($user->id)
        ->and($generation->status->value)->toBe('pending')
        ->and($generation->credits_used)->toBe(0);

    Storage::disk('private')->assertExists($generation->original_path);
});

it('stores the file under the correct path structure', function () {
    $user = User::factory()->create();
    $file = UploadedFile::fake()->image('photo.png', 800, 600);

    $response = $this->actingAs($user)
        ->postJson('/image', ['image' => $file]);

    $generation = ImageGeneration::find($response->json('generation_id'));

    expect($generation->original_path)->toStartWith("images/originals/{$user->id}/")
        ->and($generation->original_path)->toEndWith('.png');
});

it('accepts jpeg files', function () {
    $user = User::factory()->create();
    $file = UploadedFile::fake()->image('photo.jpeg', 800, 600)->mimeType('image/jpeg');

    $this->actingAs($user)
        ->postJson('/image', ['image' => $file])
        ->assertStatus(201);
});

it('rejects files with invalid mime types', function () {
    $user = User::factory()->create();
    $file = UploadedFile::fake()->create('document.pdf', 100, 'application/pdf');

    $this->actingAs($user)
        ->postJson('/image', ['image' => $file])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['image']);
});

it('rejects files larger than 10 MB', function () {
    $user = User::factory()->create();
    // 10241 KB = just over 10 MB
    $file = UploadedFile::fake()->image('large.jpg')->size(10241);

    $this->actingAs($user)
        ->postJson('/image', ['image' => $file])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['image']);
});

it('rejects requests without a file', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->postJson('/image', [])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['image']);
});

it('redirects unauthenticated users', function () {
    $file = UploadedFile::fake()->image('photo.jpg');

    $this->postJson('/image', ['image' => $file])
        ->assertStatus(401);
});
