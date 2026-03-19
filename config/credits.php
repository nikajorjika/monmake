<?php

return [
    'packages' => [
        [
            'id' => 'credits_25',
            'credits' => 25,
            'price_cents' => 499,
            'label' => '25 credits',
            'stripe_price_id' => env('STRIPE_PRICE_CREDITS_25'),
        ],
        [
            'id' => 'credits_60',
            'credits' => 60,
            'price_cents' => 999,
            'label' => '60 credits',
            'stripe_price_id' => env('STRIPE_PRICE_CREDITS_60'),
        ],
        [
            'id' => 'credits_150',
            'credits' => 150,
            'price_cents' => 1999,
            'label' => '150 credits',
            'stripe_price_id' => env('STRIPE_PRICE_CREDITS_150'),
        ],
    ],
];
