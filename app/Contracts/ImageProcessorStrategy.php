<?php

namespace App\Contracts;

use App\Models\ImageGeneration;

interface ImageProcessorStrategy
{
    /**
     * Process an image generation and return an array of absolute temp file paths.
     * The array length must match $generation->variant_count.
     *
     * @return string[] Absolute filesystem paths to the processed image(s).
     *
     * @throws \RuntimeException on provider error.
     */
    public function process(ImageGeneration $generation): array;
}
