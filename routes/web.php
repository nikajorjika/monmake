<?php

use App\Http\Controllers\BillingController;
use App\Http\Controllers\ImageController;
use App\Http\Controllers\StripeWebhookController;
use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Public — visible to guests (preview) and authenticated users (full tool)
Route::get('/', fn () => Inertia::render('app'))->name('app');

// Stripe webhook — no auth, no CSRF
Route::post('/stripe/webhook', [StripeWebhookController::class, 'handle'])
    ->name('stripe.webhook')
    ->withoutMiddleware([VerifyCsrfToken::class]);

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    // Image processing
    Route::post('/image', [ImageController::class, 'store'])->name('image.store');
    Route::post('/image/{generation}/process', [ImageController::class, 'process'])->name('image.process');
    Route::get('/image/{generation}/status', [ImageController::class, 'status'])->name('image.status');
    Route::get('/image/{generation}/result', [ImageController::class, 'result'])->name('image.result');
    Route::get('/image/{generation}/variants', [ImageController::class, 'variants'])->name('image.variants');
    Route::get('/image/{generation}/variant/{variant}', [ImageController::class, 'variant'])->name('image.variant');

    // Billing
    Route::get('/billing', [BillingController::class, 'index'])->name('billing.index');
    Route::post('/billing/checkout', [BillingController::class, 'checkout'])->name('billing.checkout');
    Route::get('/billing/success', [BillingController::class, 'success'])->name('billing.success');
    Route::get('/billing/cancel', [BillingController::class, 'cancel'])->name('billing.cancel');
});

require __DIR__.'/settings.php';
