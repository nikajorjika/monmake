<?php

use App\Contracts\ImageProcessorInterface;
use App\Enums\ActionType;
use App\Enums\GenerationStatus;
use App\Jobs\ProcessImageGeneration;
use App\Models\ImageGeneration;
use App\Models\User;
use App\Services\FakeImageProcessor;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('private');
    $this->app->bind(ImageProcessorInterface::class, FakeImageProcessor::class);
});

function makeProcessableGeneration(User $user): ImageGeneration
{
    $originalPath = "images/originals/{$user->id}/test.jpg";
    Storage::disk('private')->put($originalPath, 'fake image bytes');

    return ImageGeneration::create([
        'user_id' => $user->id,
        'original_path' => $originalPath,
        'action_type' => ActionType::Enhance,
        'status' => GenerationStatus::Pending,
        'credits_used' => 1,
        'attempts' => 0,
    ]);
}

it('sets status to completed and stores processed_path on success', function () {
    $user = User::factory()->create();
    $generation = makeProcessableGeneration($user);

    (new ProcessImageGeneration($generation))->handle(new FakeImageProcessor());

    $generation->refresh();
    expect($generation->status)->toBe(GenerationStatus::Completed)
        ->and($generation->processed_path)->toStartWith("images/processed/{$user->id}/")
        ->and($generation->processed_path)->toEndWith('.jpg');
});

it('stores the processed file on the private disk', function () {
    $user = User::factory()->create();
    $generation = makeProcessableGeneration($user);

    (new ProcessImageGeneration($generation))->handle(new FakeImageProcessor());

    $generation->refresh();
    Storage::disk('private')->assertExists($generation->processed_path);
});

it('sets status to processing and increments attempts before calling the processor', function () {
    $user = User::factory()->create();
    $generation = makeProcessableGeneration($user);
    expect($generation->attempts)->toBe(0);

    (new ProcessImageGeneration($generation))->handle(new FakeImageProcessor());

    $generation->refresh();
    expect($generation->attempts)->toBe(1);
});

it('sets status to failed and records error_message when the processor throws', function () {
    $user = User::factory()->create();
    $generation = makeProcessableGeneration($user);

    $failingProcessor = new class implements ImageProcessorInterface {
        public function process(string $localPath, string $action): string
        {
            throw new RuntimeException('Provider exploded');
        }
    };

    expect(fn () => (new ProcessImageGeneration($generation))->handle($failingProcessor))
        ->toThrow(RuntimeException::class);

    $generation->refresh();
    expect($generation->status)->toBe(GenerationStatus::Failed)
        ->and($generation->error_message)->toBe('Provider exploded');
});

it('does not leave the source temp file behind after a successful run', function () {
    $user = User::factory()->create();
    $generation = makeProcessableGeneration($user);

    // Intercept the temp path created inside the job by wrapping the processor
    $capturedTempPath = null;
    $spy = new class (new FakeImageProcessor(), $capturedTempPath) implements ImageProcessorInterface {
        public ?string $capturedPath = null;

        public function __construct(private FakeImageProcessor $inner, mixed &$ref) {}

        public function process(string $localPath, string $action): string
        {
            $this->capturedPath = $localPath;
            return $this->inner->process($localPath, $action);
        }
    };

    (new ProcessImageGeneration($generation))->handle($spy);

    expect($spy->capturedPath)->not->toBeNull();
    expect(file_exists($spy->capturedPath))->toBeFalse();
});
