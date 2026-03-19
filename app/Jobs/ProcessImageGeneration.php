<?php

namespace App\Jobs;

use App\Contracts\ImageProcessorInterface;
use App\Enums\GenerationStatus;
use App\Models\ImageGeneration;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class ProcessImageGeneration implements ShouldQueue
{
    use Queueable;

    public function __construct(public readonly ImageGeneration $generation) {}

    public function handle(ImageProcessorInterface $processor): void
    {
        $this->generation->update([
            'status' => GenerationStatus::Processing,
            'attempts' => $this->generation->attempts + 1,
        ]);

        $tempSource = null;
        $tempResult = null;

        try {
            // Write original from storage to a local temp file for the processor
            $originalContents = Storage::disk('private')->get($this->generation->original_path);
            $ext = pathinfo($this->generation->original_path, PATHINFO_EXTENSION) ?: 'jpg';
            $tempSource = tempnam(sys_get_temp_dir(), 'img_src_') . ".{$ext}";
            file_put_contents($tempSource, $originalContents);

            // Run the AI transformation
            $tempResult = $processor->process($tempSource, $this->generation->action_type->value);

            // Store the result at the canonical processed path
            $ulid = (string) Str::ulid();
            $processedPath = "images/processed/{$this->generation->user_id}/{$ulid}.{$ext}";
            Storage::disk('private')->put($processedPath, file_get_contents($tempResult));

            $this->generation->update([
                'status' => GenerationStatus::Completed,
                'processed_path' => $processedPath,
            ]);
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
            if ($tempSource && file_exists($tempSource)) {
                @unlink($tempSource);
            }
            if ($tempResult && file_exists($tempResult)) {
                @unlink($tempResult);
            }
        }
    }

    public function failed(Throwable $e): void
    {
        // Only update if the job failed before handle() could set status=failed
        // (e.g. job deserialization failure or queue-level failure)
        if ($this->generation->status !== GenerationStatus::Failed) {
            $this->generation->update([
                'status' => GenerationStatus::Failed,
                'error_message' => $e->getMessage(),
            ]);
        }
    }
}
