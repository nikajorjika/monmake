<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\CreditService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Stripe\Exception\SignatureVerificationException;
use Stripe\Stripe;
use Stripe\Webhook;

class StripeWebhookController extends Controller
{
    public function __construct(private readonly CreditService $creditService) {}

    public function handle(Request $request): Response
    {
        $payload = $request->getContent();
        $sigHeader = $request->header('Stripe-Signature');
        $webhookSecret = config('services.stripe.webhook_secret');

        try {
            Stripe::setApiKey(config('services.stripe.secret'));
            $event = Webhook::constructEvent($payload, $sigHeader, $webhookSecret);
        } catch (SignatureVerificationException $e) {
            Log::warning('Stripe webhook signature verification failed', ['error' => $e->getMessage()]);

            return response('Invalid signature.', 400);
        }

        // Idempotency: skip already-processed events
        $alreadyProcessed = DB::table('processed_webhook_events')
            ->where('stripe_event_id', $event->id)
            ->exists();

        if ($alreadyProcessed) {
            return response('Already processed.', 200);
        }

        if ($event->type === 'checkout.session.completed') {
            $this->handleCheckoutCompleted($event->data->object);
        }

        // Mark as processed
        DB::table('processed_webhook_events')->insert([
            'stripe_event_id' => $event->id,
            'processed_at' => now(),
        ]);

        return response('OK', 200);
    }

    private function handleCheckoutCompleted(object $session): void
    {
        $userId = $session->client_reference_id ?? $session->metadata->user_id ?? null;
        $packageId = $session->metadata->package_id ?? null;
        $credits = (int) ($session->metadata->credits ?? 0);

        if (! $userId || ! $packageId || $credits <= 0) {
            Log::error('Stripe webhook: missing metadata on checkout session', [
                'session_id' => $session->id,
            ]);

            return;
        }

        $user = User::find($userId);

        if (! $user) {
            Log::error('Stripe webhook: user not found', ['user_id' => $userId]);

            return;
        }

        $this->creditService->grant(
            user: $user,
            amount: $credits,
            reason: 'credit_purchase',
            referenceType: 'stripe_checkout_session',
            referenceId: $session->id,
        );
    }
}
