<?php

namespace App\Http\Controllers;

use App\Enums\GenerationStatus;
use App\Enums\ToolType;
use App\Http\Requests\ProcessImageRequest;
use App\Http\Requests\StoreImageRequest;
use App\Jobs\ProcessImageGeneration;
use App\Models\ImageGeneration;
use App\Models\ImageGenerationVariant;
use App\Services\CreditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class ImageController extends Controller
{
    public function __construct(private readonly CreditService $creditService) {}

    public function store(StoreImageRequest $request): JsonResponse
    {
        $file = $request->file('image');
        $ulid = (string) Str::ulid();
        $ext = strtolower($file->getClientOriginalExtension());
        $path = "images/originals/{$request->user()->id}/{$ulid}.{$ext}";

        Storage::disk('private')->put($path, $file->getContent());

        $generation = ImageGeneration::create([
            'user_id' => $request->user()->id,
            'original_path' => $path,
            'status' => GenerationStatus::Pending,
            'credits_used' => 0,
        ]);

        return response()->json(['generation_id' => $generation->id], 201);
    }

    public function process(ProcessImageRequest $request, ImageGeneration $generation): JsonResponse
    {
        abort_if($generation->user_id !== $request->user()->id, 403);

        $toolType = ToolType::from($request->validated('tool_type'));
        $cost = $toolType->creditCost();
        $variantCount = $toolType->variantCount();

        $this->creditService->deduct(
            $request->user(),
            $cost,
            $toolType->value,
            $generation,
        );

        $generation->update([
            'tool_type' => $toolType,
            'variant_count' => $variantCount,
            'metadata' => $request->validated('metadata'),
            'status' => GenerationStatus::Pending,
            'credits_used' => $cost,
        ]);

        ProcessImageGeneration::dispatch($generation);

        return response()->json(['status' => 'queued'], 202);
    }

    public function status(Request $request, ImageGeneration $generation): JsonResponse
    {
        abort_if($generation->user_id !== $request->user()->id, 403);

        return response()->json([
            'status' => $generation->status->value,
            'processed_path' => $generation->processed_path,
            'variant_count' => $generation->variant_count ?? 1,
        ]);
    }

    public function result(Request $request, ImageGeneration $generation): SymfonyResponse
    {
        abort_if($generation->user_id !== $request->user()->id, 403);
        abort_if($generation->status !== GenerationStatus::Completed || ! $generation->processed_path, 404);

        $ext = strtolower(pathinfo($generation->processed_path, PATHINFO_EXTENSION));
        $mimeType = $this->mimeFromExt($ext);

        return Storage::disk('private')->response($generation->processed_path, null, [
            'Content-Type' => $mimeType,
        ]);
    }

    public function variants(Request $request, ImageGeneration $generation): JsonResponse
    {
        abort_if($generation->user_id !== $request->user()->id, 403);
        abort_if($generation->status !== GenerationStatus::Completed, 404);

        $variants = $generation->variants->map(fn (ImageGenerationVariant $v) => [
            'id' => $v->id,
            'url' => route('image.variant', [$generation, $v]),
            'sort_order' => $v->sort_order,
        ]);

        return response()->json(['variants' => $variants]);
    }

    public function variant(Request $request, ImageGeneration $generation, ImageGenerationVariant $variant): SymfonyResponse
    {
        abort_if($generation->user_id !== $request->user()->id, 403);
        abort_if($variant->image_generation_id !== $generation->id, 404);

        $ext = strtolower(pathinfo($variant->processed_path, PATHINFO_EXTENSION));
        $mimeType = $this->mimeFromExt($ext);

        return Storage::disk('private')->download($variant->processed_path, "variant-{$variant->sort_order}.{$ext}", [
            'Content-Type' => $mimeType,
        ]);
    }

    private function mimeFromExt(string $ext): string
    {
        return match ($ext) {
            'png' => 'image/png',
            'webp' => 'image/webp',
            'gif' => 'image/gif',
            default => 'image/jpeg',
        };
    }
}
