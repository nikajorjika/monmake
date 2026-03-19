<?php

namespace App\Listeners;

use App\Enums\CreditDirection;
use App\Models\CreditTransaction;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\DB;

class GrantStarterCredits
{
    public function handle(Registered $event): void
    {
        DB::transaction(function () use ($event) {
            $user = $event->user;

            $user->update(['credits' => 10]);

            CreditTransaction::create([
                'user_id' => $user->id,
                'amount' => 10,
                'direction' => CreditDirection::Credit,
                'reason' => 'starter_grant',
            ]);
        });
    }
}
