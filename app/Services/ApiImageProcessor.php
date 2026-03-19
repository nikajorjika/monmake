<?php

namespace App\Services;

use App\Contracts\ImageProcessorInterface;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Real AI provider implementation.
 * Sends the image to the configured AI_PROVIDER_URL and returns the processed result.
 *
 * Adjust the request format (multipart fields, response parsing) to match
 * the actual provider's API contract when integrating.
 */
class ApiImageProcessor implements ImageProcessorInterface
{
    public function __construct(
        private readonly string $apiKey,
        private readonly string $apiUrl,
    ) {}

    public function process(string $localPath, string $action): string
    {
        if (! file_exists($localPath)) {
            throw new RuntimeException("Source file not found: {$localPath}");
        }

        try {
            $response = Http::withToken($this->apiKey)
                ->timeout(120)
                ->attach('image', file_get_contents($localPath), basename($localPath))
                ->post($this->apiUrl, ['action' => $action])
                ->throw();
        } catch (RequestException $e) {
            throw new RuntimeException(
                'AI provider request failed: ' . $e->response->status(),
                previous: $e,
            );
        }

        $ext = pathinfo($localPath, PATHINFO_EXTENSION) ?: 'jpg';
        $dest = tempnam(sys_get_temp_dir(), 'api_processed_') . ".{$ext}";

        if (file_put_contents($dest, $response->body()) === false) {
            throw new RuntimeException('ApiImageProcessor: failed to write result to temp file.');
        }

        return $dest;
    }
}
