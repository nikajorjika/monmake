<?php

namespace App\Http\Controllers;

use App\Enums\ActionType;
use App\Enums\GenerationStatus;
use App\Http\Requests\ProcessImageRequest;
use App\Http\Requests\StoreImageRequest;
use Illuminate\Http\Request;
use App\Jobs\ProcessImageGeneration;
use App\Models\ImageGeneration;
use App\Services\CreditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;
use Illuminate\Support\Str;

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

    public function status(Request $request, ImageGeneration $generation): JsonResponse
    {
        abort_if($generation->user_id !== $request->user()->id, 403);

        return response()->json([
            'status' => $generation->status->value,
            'processed_path' => $generation->processed_path,
        ]);
    }

    public function result(Request $request, ImageGeneration $generation): SymfonyResponse
    {
        abort_if($generation->user_id !== $request->user()->id, 403);
        abort_if($generation->status !== GenerationStatus::Completed || ! $generation->processed_path, 404);

        $ext = strtolower(pathinfo($generation->processed_path, PATHINFO_EXTENSION));
        $mimeType = $ext === 'png' ? 'image/png' : 'image/jpeg';

        return Storage::disk('private')->response($generation->processed_path, null, [
            'Content-Type' => $mimeType,
        ]);
    }

    public function process(ProcessImageRequest $request, ImageGeneration $generation): JsonResponse
    {
        abort_if($generation->user_id !== $request->user()->id, 403);

        $actionType = ActionType::from($request->validated('action_type'));
        $cost = $actionType->creditCost();

        $this->creditService->deduct(
            $request->user(),
            $cost,
            $actionType->value,
            $generation,
        );

        $generation->update([
            'action_type' => $actionType,
            'status' => GenerationStatus::Pending,
            'credits_used' => $cost,
        ]);

        ProcessImageGeneration::dispatch($generation);

        return response()->json(['status' => 'queued'], 202);
    }
}
