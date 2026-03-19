<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ImageGenerationVariant extends Model
{
    use HasUlids;

    public $timestamps = false;

    const CREATED_AT = 'created_at';

    protected $fillable = [
        'image_generation_id',
        'processed_path',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
        ];
    }

    public function generation(): BelongsTo
    {
        return $this->belongsTo(ImageGeneration::class, 'image_generation_id');
    }
}
