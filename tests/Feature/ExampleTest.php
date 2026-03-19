<?php

use App\Models\User;

it('shows landing page to unauthenticated visitors', function () {
    $this->withoutVite()->get('/')->assertStatus(200);
});

it('renders app page for authenticated users', function () {
    $user = User::factory()->create();

    $this->withoutVite()->actingAs($user)->get('/')->assertStatus(200);
});
