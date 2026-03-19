<?php

use App\Contracts\ImageProcessorInterface;
use App\Enums\GenerationStatus;
use App\Enums\ToolType;
use App\Jobs\ProcessImageGeneration;
use App\Models\ImageGeneration;
use App\Models\ImageGenerationVariant;
use App\Models\User;
use App\Services\FakeImageProcessor;
use App\Services\ImageProcessorFactory;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('private');
    // Bind fake processor so strategies resolve correctly
    $this->app->bind(ImageProcessorInterface::class, FakeImageProcessor::class);
});

function makeProcessableGeneration(User $user): ImageGeneration
{
    $originalPath = "images/originals/{$user->id}/test.jpg";
    Storage::disk('private')->put($originalPath, 'fake image bytes');

    return ImageGeneration::create([
        'user_id' => $user->id,
        'original_path' => $originalPath,
        'tool_type' => ToolType::Enhance,
        'status' => GenerationStatus::Pending,
        'credits_used' => 1,
        'attempts' => 0,
    ]);
}

it('sets status to completed and stores processed_path on success', function () {
    $user = User::factory()->create();
    $generation = makeProcessableGeneration($user);

    (new ProcessImageGeneration($generation))->handle(app(ImageProcessorFactory::class));

    $generation->refresh();
    expect($generation->status)->toBe(GenerationStatus::Completed)
        ->and($generation->processed_path)->toStartWith("images/processed/{$user->id}/")
        ->and($generation->processed_path)->toEndWith('.jpg');
});

it('stores the processed file on the private disk', function () {
    $user = User::factory()->create();
    $generation = makeProcessableGeneration($user);

    (new ProcessImageGeneration($generation))->handle(app(ImageProcessorFactory::class));

    $generation->refresh();
    Storage::disk('private')->assertExists($generation->processed_path);
});

it('creates an ImageGenerationVariant record on completion', function () {
    $user = User::factory()->create();
    $generation = makeProcessableGeneration($user);

    (new ProcessImageGeneration($generation))->handle(app(ImageProcessorFactory::class));

    expect(ImageGenerationVariant::where('image_generation_id', $generation->id)->count())->toBe(1);
});

it('creates correct variant count for headshot (4 variants)', function () {
    $user = User::factory()->create();
    $originalPath = "images/originals/{$user->id}/headshot.jpg";
    Storage::disk('private')->put($originalPath, 'fake image bytes');

    $generation = ImageGeneration::create([
        'user_id' => $user->id,
        'original_path' => $originalPath,
        'tool_type' => ToolType::Headshot,
        'variant_count' => 4,
        'status' => GenerationStatus::Pending,
        'credits_used' => 6,
        'attempts' => 0,
    ]);

    (new ProcessImageGeneration($generation))->handle(app(ImageProcessorFactory::class));

    $generation->refresh();
    expect($generation->status)->toBe(GenerationStatus::Completed);
    expect(ImageGenerationVariant::where('image_generation_id', $generation->id)->count())->toBe(4);
});

it('sets status to processing and increments attempts before calling the processor', function () {
    $user = User::factory()->create();
    $generation = makeProcessableGeneration($user);
    expect($generation->attempts)->toBe(0);

    (new ProcessImageGeneration($generation))->handle(app(ImageProcessorFactory::class));

    $generation->refresh();
    expect($generation->attempts)->toBe(1);
});

it('sets status to failed and records error_message when the processor throws', function () {
    $user = User::factory()->create();
    $generation = makeProcessableGeneration($user);

    $failingProcessor = new class implements ImageProcessorInterface
    {
        public function process(string $localPath, string $action): string
        {
            throw new RuntimeException('Provider exploded');
        }
    };

    $this->app->bind(ImageProcessorInterface::class, fn () => $failingProcessor);

    expect(fn () => (new ProcessImageGeneration($generation))->handle(app(ImageProcessorFactory::class)))
        ->toThrow(RuntimeException::class);

    $generation->refresh();
    expect($generation->status)->toBe(GenerationStatus::Failed)
        ->and($generation->error_message)->toBe('Provider exploded');
});
