<?php

use App\Http\Controllers\ImageController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Public — visible to guests (preview) and authenticated users (full tool)
Route::get('/', fn () => Inertia::render('app'))->name('app');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    Route::post('/image', [ImageController::class, 'store'])->name('image.store');
    Route::post('/image/{generation}/process', [ImageController::class, 'process'])->name('image.process');
    Route::get('/image/{generation}/status', [ImageController::class, 'status'])->name('image.status');
    Route::get('/image/{generation}/result', [ImageController::class, 'result'])->name('image.result');
});

require __DIR__.'/settings.php';
