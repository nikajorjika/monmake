<?php

namespace App\Models;

use App\Enums\ActionType;
use App\Enums\GenerationStatus;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ImageGeneration extends Model
{
    use HasUlids;

    protected $fillable = [
        'user_id',
        'original_path',
        'processed_path',
        'action_type',
        'status',
        'error_message',
        'credits_used',
        'attempts',
    ];

    protected function casts(): array
    {
        return [
            'action_type' => ActionType::class,
            'status' => GenerationStatus::class,
            'credits_used' => 'integer',
            'attempts' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
