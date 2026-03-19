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
});

require __DIR__.'/settings.php';
