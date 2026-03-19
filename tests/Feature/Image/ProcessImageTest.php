<?php

use App\Enums\CreditDirection;
use App\Enums\GenerationStatus;
use App\Enums\ToolType;
use App\Jobs\ProcessImageGeneration;
use App\Models\CreditTransaction;
use App\Models\ImageGeneration;
use App\Models\User;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('private');
    Queue::fake();
});

// ─── Helper ───────────────────────────────────────────────────────────────────

function makeGeneration(User $user): ImageGeneration
{
    return ImageGeneration::create([
        'user_id' => $user->id,
        'original_path' => "images/originals/{$user->id}/test.jpg",
        'status' => GenerationStatus::Pending,
        'credits_used' => 0,
    ]);
}

// ─── Success ──────────────────────────────────────────────────────────────────

it('deducts credits and dispatches the job on a valid request', function () {
    $user = User::factory()->create(['credits' => 10]);
    $generation = makeGeneration($user);

    $this->actingAs($user)
        ->postJson("/image/{$generation->id}/process", ['tool_type' => 'enhance'])
        ->assertStatus(202)
        ->assertJson(['status' => 'queued']);

    expect($user->fresh()->credits)->toBe(9);
    Queue::assertPushed(ProcessImageGeneration::class);
});

it('inserts a debit credit transaction on success', function () {
    $user = User::factory()->create(['credits' => 10]);
    $generation = makeGeneration($user);

    $this->actingAs($user)
        ->postJson("/image/{$generation->id}/process", ['tool_type' => 'enhance']);

    $tx = CreditTransaction::where('user_id', $user->id)
        ->where('direction', CreditDirection::Debit->value)
        ->first();

    expect($tx)->not->toBeNull()
        ->and($tx->amount)->toBe(1)
        ->and($tx->reason)->toBe('enhance')
        ->and($tx->reference_id)->toBe($generation->id);
});

it('updates the generation with tool_type and credits_used', function () {
    $user = User::factory()->create(['credits' => 10]);
    $generation = makeGeneration($user);

    $this->actingAs($user)
        ->postJson("/image/{$generation->id}/process", ['tool_type' => 'make_professional']);

    $generation->refresh();
    expect($generation->tool_type)->toBe(ToolType::MakeProfessional)
        ->and($generation->credits_used)->toBe(2)
        ->and($generation->status)->toBe(GenerationStatus::Pending);
});

it('deducts the correct cost for make_professional (2 credits)', function () {
    $user = User::factory()->create(['credits' => 5]);
    $generation = makeGeneration($user);

    $this->actingAs($user)
        ->postJson("/image/{$generation->id}/process", ['tool_type' => 'make_professional'])
        ->assertStatus(202);

    expect($user->fresh()->credits)->toBe(3);
});

// ─── Insufficient credits ─────────────────────────────────────────────────────

it('returns 422 when the user has insufficient credits', function () {
    $user = User::factory()->create(['credits' => 0]);
    $generation = makeGeneration($user);

    $this->actingAs($user)
        ->postJson("/image/{$generation->id}/process", ['tool_type' => 'enhance'])
        ->assertStatus(422)
        ->assertJson(['message' => 'Not enough credits.']);

    expect($user->fresh()->credits)->toBe(0);
    Queue::assertNothingPushed();
});

it('does not create a credit transaction when credits are insufficient', function () {
    $user = User::factory()->create(['credits' => 1]);
    $generation = makeGeneration($user);

    $this->actingAs($user)
        ->postJson("/image/{$generation->id}/process", ['tool_type' => 'make_professional']);

    expect(CreditTransaction::where('user_id', $user->id)->where('direction', 'debit')->count())->toBe(0);
});

// ─── Validation ───────────────────────────────────────────────────────────────

it('returns 422 for a missing tool_type', function () {
    $user = User::factory()->create(['credits' => 10]);
    $generation = makeGeneration($user);

    $this->actingAs($user)
        ->postJson("/image/{$generation->id}/process", [])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['tool_type']);
});

it('returns 422 for an invalid tool_type', function () {
    $user = User::factory()->create(['credits' => 10]);
    $generation = makeGeneration($user);

    $this->actingAs($user)
        ->postJson("/image/{$generation->id}/process", ['tool_type' => 'fly_to_moon'])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['tool_type']);
});

it('returns 403 when the generation belongs to a different user', function () {
    $owner = User::factory()->create(['credits' => 10]);
    $other = User::factory()->create(['credits' => 10]);
    $generation = makeGeneration($owner);

    $this->actingAs($other)
        ->postJson("/image/{$generation->id}/process", ['tool_type' => 'enhance'])
        ->assertStatus(403);
});

it('returns 401 for unauthenticated requests', function () {
    $user = User::factory()->create(['credits' => 10]);
    $generation = makeGeneration($user);

    $this->postJson("/image/{$generation->id}/process", ['tool_type' => 'enhance'])
        ->assertStatus(401);
});

it('stores metadata for background tool type', function () {
    $user = User::factory()->create(['credits' => 10]);
    $generation = makeGeneration($user);

    $this->actingAs($user)
        ->postJson("/image/{$generation->id}/process", [
            'tool_type' => 'background',
            'metadata' => ['background_type' => 'studio'],
        ])
        ->assertStatus(202);

    $generation->refresh();
    expect($generation->metadata)->toBe(['background_type' => 'studio']);
});

it('returns 422 for an invalid background_type', function () {
    $user = User::factory()->create(['credits' => 10]);
    $generation = makeGeneration($user);

    $this->actingAs($user)
        ->postJson("/image/{$generation->id}/process", [
            'tool_type' => 'background',
            'metadata' => ['background_type' => 'space_station'],
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['metadata.background_type']);
});
