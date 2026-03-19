<?php

namespace App\Services;

use App\Contracts\ImageProcessorInterface;
use RuntimeException;

/**
 * No-op processor for local development and testing.
 * Returns a copy of the original image as the "processed" result.
 */
class FakeImageProcessor implements ImageProcessorInterface
{
    public function process(string $localPath, string $action): string
    {
        if (! file_exists($localPath)) {
            throw new RuntimeException("Source file not found: {$localPath}");
        }

        $ext = pathinfo($localPath, PATHINFO_EXTENSION);
        $dest = tempnam(sys_get_temp_dir(), 'fake_processed_') . ".{$ext}";

        if (! copy($localPath, $dest)) {
            throw new RuntimeException('FakeImageProcessor: failed to copy source file.');
        }

        return $dest;
    }
}
