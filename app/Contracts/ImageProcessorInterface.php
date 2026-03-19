<?php

namespace App\Contracts;

interface ImageProcessorInterface
{
    /**
     * Process an image file and return the absolute path to the processed result.
     *
     * @param  string  $localPath  Absolute filesystem path to the source image.
     * @param  string  $action     Action slug (e.g. "enhance", "make_professional").
     * @return string Absolute filesystem path to the processed image (temp file).
     *
     * @throws \RuntimeException on provider error.
     */
    public function process(string $localPath, string $action): string;
}
