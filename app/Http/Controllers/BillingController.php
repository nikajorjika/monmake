<?php

namespace App\Http\Controllers;

use App\Models\CreditTransaction;
use App\ValueObjects\CreditPackage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Stripe\Checkout\Session;
use Stripe\Stripe;

class BillingController extends Controller
{
    public function index(Request $request): Response
    {
        $transactions = CreditTransaction::where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->limit(20)
            ->get()
            ->map(fn (CreditTransaction $t) => [
                'id' => $t->id,
                'amount' => $t->amount,
                'direction' => $t->direction->value,
                'reason' => $t->reason,
                'created_at' => $t->created_at->toIso8601String(),
            ]);

        return Inertia::render('billing', [
            'credits' => $request->user()->credits,
            'transactions' => $transactions,
        ]);
    }

    public function checkout(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'package_id' => ['required', 'string'],
        ]);

        $packages = collect(config('credits.packages', []))->keyBy('id');
        $packageData = $packages->get($validated['package_id']);

        abort_if($packageData === null, 422, 'Invalid package.');

        $package = CreditPackage::fromConfig($packageData);

        Stripe::setApiKey(config('services.stripe.secret'));

        $session = Session::create([
            'mode' => 'payment',
            'line_items' => [[
                'price_data' => [
                    'currency' => 'usd',
                    'unit_amount' => $package->priceCents,
                    'product_data' => [
                        'name' => $package->label,
                        'description' => "{$package->credits} AI Studio credits",
                    ],
                ],
                'quantity' => 1,
            ]],
            'client_reference_id' => (string) $request->user()->id,
            'metadata' => [
                'package_id' => $package->id,
                'credits' => $package->credits,
                'user_id' => (string) $request->user()->id,
            ],
            'success_url' => route('billing.success').'?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => route('billing.cancel'),
        ]);

        return response()->json(['checkout_url' => $session->url]);
    }

    public function success(Request $request): Response
    {
        return Inertia::render('billing/success');
    }

    public function cancel(Request $request): RedirectResponse
    {
        return redirect()->route('billing.index');
    }
}
