<?php

namespace App\Http\Controllers;

use App\Enums\ActionType;
use App\Enums\GenerationStatus;
use App\Http\Requests\ProcessImageRequest;
use App\Http\Requests\StoreImageRequest;
use App\Jobs\ProcessImageGeneration;
use App\Models\ImageGeneration;
use App\Services\CreditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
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
