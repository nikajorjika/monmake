<?php

namespace App\Services\Strategies;

use App\Contracts\ImageProcessorInterface;
use App\Contracts\ImageProcessorStrategy;
use App\Models\ImageGeneration;

class HeadshotStrategy extends BaseStrategy implements ImageProcessorStrategy
{
    public function __construct(private readonly ImageProcessorInterface $processor) {}

    public function process(ImageGeneration $generation): array
    {
        $tempSource = $this->makeTempSource($generation);
        $results = [];

        try {
            $variantCount = $generation->variant_count ?: (int) config('tools.headshot.variants', 4);

            for ($i = 0; $i < $variantCount; $i++) {
                $results[] = $this->processor->process($tempSource, "headshot_variant_{$i}");
            }

            return $results;
        } finally {
            if (file_exists($tempSource)) {
                @unlink($tempSource);
            }
        }
    }
}
