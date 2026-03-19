<?php

namespace App\Jobs;

use App\Enums\GenerationStatus;
use App\Models\ImageGeneration;
use App\Models\ImageGenerationVariant;
use App\Services\ImageProcessorFactory;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

class ProcessImageGeneration implements ShouldQueue
{
    use Queueable;

    public function __construct(public readonly ImageGeneration $generation) {}

    public function handle(ImageProcessorFactory $factory): void
    {
        $this->generation->update([
            'status' => GenerationStatus::Processing,
            'attempts' => $this->generation->attempts + 1,
        ]);

        $tempResults = [];

        try {
            $toolType = $this->generation->effectiveToolType();
            $strategy = $factory->make($toolType);

            $tempResults = $strategy->process($this->generation);

            $ext = strtolower(pathinfo($this->generation->original_path, PATHINFO_EXTENSION)) ?: 'jpg';
            $userId = $this->generation->user_id;
            $generationId = $this->generation->id;
            $variantCount = count($tempResults);

            if ($variantCount === 1) {
                // Single-output: keep backwards-compatible processed_path on the generation
                $processedPath = "images/processed/{$userId}/{$generationId}.{$ext}";
                Storage::disk('private')->put($processedPath, file_get_contents($tempResults[0]));

                ImageGenerationVariant::create([
                    'image_generation_id' => $generationId,
                    'processed_path' => $processedPath,
                    'sort_order' => 0,
                ]);

                $this->generation->update([
                    'status' => GenerationStatus::Completed,
                    'processed_path' => $processedPath,
                    'variant_count' => 1,
                ]);
            } else {
                // Multi-output: store each variant
                $resultExt = strtolower(pathinfo($tempResults[0], PATHINFO_EXTENSION)) ?: $ext;
                $variants = [];

                foreach ($tempResults as $i => $tempPath) {
                    $variantExt = strtolower(pathinfo($tempPath, PATHINFO_EXTENSION)) ?: $resultExt;
                    $processedPath = "images/processed/{$userId}/{$generationId}/variant_{$i}.{$variantExt}";
                    Storage::disk('private')->put($processedPath, file_get_contents($tempPath));
                    $variants[] = $processedPath;

                    ImageGenerationVariant::create([
                        'image_generation_id' => $generationId,
                        'processed_path' => $processedPath,
                        'sort_order' => $i,
                    ]);
                }

                $this->generation->update([
                    'status' => GenerationStatus::Completed,
                    'processed_path' => $variants[0], // First variant as primary
                    'variant_count' => $variantCount,
                ]);
            }
        } catch (Throwable $e) {
            Log::error('ProcessImageGeneration failed', [
                'generation_id' => $this->generation->id,
                'error' => $e->getMessage(),
            ]);

            $this->generation->update([
                'status' => GenerationStatus::Failed,
                'error_message' => $e->getMessage(),
            ]);

            throw $e;
        } finally {
            foreach ($tempResults as $tempPath) {
                if ($tempPath && file_exists($tempPath)) {
                    @unlink($tempPath);
                }
            }
        }
    }

    public function failed(Throwable $e): void
    {
        if ($this->generation->status !== GenerationStatus::Failed) {
            $this->generation->update([
                'status' => GenerationStatus::Failed,
                'error_message' => $e->getMessage(),
            ]);
        }
    }
}
