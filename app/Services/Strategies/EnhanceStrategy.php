<?php

namespace App\Services\Strategies;

use App\Contracts\ImageProcessorInterface;
use App\Contracts\ImageProcessorStrategy;
use App\Models\ImageGeneration;

class EnhanceStrategy extends BaseStrategy implements ImageProcessorStrategy
{
    public function __construct(private readonly ImageProcessorInterface $processor) {}

    public function process(ImageGeneration $generation): array
    {
        $tempSource = $this->makeTempSource($generation);

        try {
            $result = $this->processor->process($tempSource, 'enhance');

            return [$result];
        } finally {
            if (file_exists($tempSource)) {
                @unlink($tempSource);
            }
        }
    }
}
