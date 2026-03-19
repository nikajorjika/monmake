<?php

namespace App\Http\Controllers;

use App\Enums\GenerationStatus;
use App\Http\Requests\StoreImageRequest;
use App\Models\ImageGeneration;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageController extends Controller
{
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
}
