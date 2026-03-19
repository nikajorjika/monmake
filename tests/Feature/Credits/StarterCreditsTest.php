<?php

use App\Enums\CreditDirection;
use App\Models\CreditTransaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('grants 10 starter credits when a new user registers', function () {
    $this->post('/register', [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $user = User::where('email', 'test@example.com')->firstOrFail();

    expect($user->credits)->toBe(10);
});

it('creates a credit transaction record on registration', function () {
    $this->post('/register', [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $user = User::where('email', 'test@example.com')->firstOrFail();

    $transaction = CreditTransaction::where('user_id', $user->id)->first();

    expect($transaction)->not->toBeNull()
        ->and($transaction->amount)->toBe(10)
        ->and($transaction->direction)->toBe(CreditDirection::Credit)
        ->and($transaction->reason)->toBe('starter_grant');
});

it('does not affect credits of existing users', function () {
    $existingUser = User::factory()->create(['credits' => 5]);

    $this->post('/register', [
        'name' => 'New User',
        'email' => 'new@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    expect($existingUser->fresh()->credits)->toBe(5);
});
