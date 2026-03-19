<?php

namespace App\Services;

use App\Enums\CreditDirection;
use App\Exceptions\InsufficientCreditsException;
use App\Models\CreditTransaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class CreditService
{
    public function deduct(User $user, int $amount, string $reason, Model $reference): void
    {
        DB::transaction(function () use ($user, $amount, $reason, $reference) {
            $locked = User::lockForUpdate()->findOrFail($user->id);

            if ($locked->credits < $amount) {
                throw new InsufficientCreditsException();
            }

            $locked->decrement('credits', $amount);

            CreditTransaction::create([
                'user_id' => $locked->id,
                'amount' => $amount,
                'direction' => CreditDirection::Debit,
                'reason' => $reason,
                'reference_type' => $reference->getMorphClass(),
                'reference_id' => (string) $reference->getKey(),
            ]);
        });
    }
}
