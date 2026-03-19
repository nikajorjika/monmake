<?php

namespace App\Services\Strategies;

use App\Contracts\ImageProcessorInterface;
use App\Contracts\ImageProcessorStrategy;
use App\Models\ImageGeneration;

class BackgroundStrategy extends BaseStrategy implements ImageProcessorStrategy
{
    public function __construct(private readonly ImageProcessorInterface $processor) {}

    public function process(ImageGeneration $generation): array
    {
        $backgroundType = $generation->metadata['background_type'] ?? 'studio';

        $tempSource = $this->makeTempSource($generation);

        try {
            $result = $this->processor->process($tempSource, "background_{$backgroundType}");

            return [$result];
        } finally {
            if (file_exists($tempSource)) {
                @unlink($tempSource);
            }
        }
    }
}
