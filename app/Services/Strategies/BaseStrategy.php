<?php

namespace App\Services\Strategies;

use App\Models\ImageGeneration;
use Illuminate\Support\Facades\Storage;

abstract class BaseStrategy
{
    /**
     * Read the original image from storage into a local temp file and return its path.
     */
    protected function makeTempSource(ImageGeneration $generation): string
    {
        $contents = Storage::disk('private')->get($generation->original_path);
        $ext = strtolower(pathinfo($generation->original_path, PATHINFO_EXTENSION)) ?: 'jpg';
        $path = tempnam(sys_get_temp_dir(), 'img_src_').".{$ext}";
        file_put_contents($path, $contents);

        return $path;
    }

    /**
     * Create a blank temp file with the given extension and return its path.
     */
    protected function makeTempOutput(string $ext = 'jpg'): string
    {
        return tempnam(sys_get_temp_dir(), 'img_out_').".{$ext}";
    }
}
