<?php

namespace App\Models;

use App\Enums\ActionType;
use App\Enums\GenerationStatus;
use App\Enums\ToolType;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ImageGeneration extends Model
{
    use HasUlids;

    protected $fillable = [
        'user_id',
        'original_path',
        'processed_path',
        'action_type',
        'tool_type',
        'variant_count',
        'metadata',
        'status',
        'error_message',
        'credits_used',
        'attempts',
    ];

    protected function casts(): array
    {
        return [
            'action_type' => ActionType::class,
            'tool_type' => ToolType::class,
            'status' => GenerationStatus::class,
            'credits_used' => 'integer',
            'attempts' => 'integer',
            'variant_count' => 'integer',
            'metadata' => 'array',
        ];
    }

    public function effectiveToolType(): ToolType
    {
        if ($this->tool_type !== null) {
            return $this->tool_type;
        }

        // Backwards compat: derive from legacy action_type
        return ToolType::from($this->action_type->value);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ImageGenerationVariant::class)->orderBy('sort_order');
    }
}
