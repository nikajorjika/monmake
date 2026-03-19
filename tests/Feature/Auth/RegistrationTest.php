<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Fortify\Features;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->skipUnlessFortifyFeature(Features::registration());
});

test('registration screen can be rendered', function () {
    $response = $this->get(route('register'));

    $response->assertOk();
});

test('new users can register', function () {
    $response = $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('app', absolute: false));
});

test('email alias is stripped and stored as canonical address', function () {
    $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'test+alias@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    expect(User::where('email', 'test@example.com')->exists())->toBeTrue();
    expect(User::where('email', 'test+alias@example.com')->exists())->toBeFalse();
});

test('registering with an email alias is blocked when the canonical address already exists', function () {
    User::factory()->create(['email' => 'test@example.com']);

    $response = $this->post(route('register.store'), [
        'name' => 'Another User',
        'email' => 'test+filter@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $response->assertSessionHasErrors('email');
    expect(User::count())->toBe(1);
});

test('registering the canonical address is blocked when an alias was used first', function () {
    // Simulate a prior alias registration — normalization stores the canonical form
    User::factory()->create(['email' => 'test@example.com']);

    $response = $this->post(route('register.store'), [
        'name' => 'Second User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $response->assertSessionHasErrors('email');
    expect(User::count())->toBe(1);
});

test('email is lowercased on registration', function () {
    $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'TEST+Alias@EXAMPLE.COM',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    expect(User::where('email', 'test@example.com')->exists())->toBeTrue();
});
