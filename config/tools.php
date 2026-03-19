<?php

return [
    'enhance' => [
        'cost' => 1,
        'variants' => 1,
        'label' => 'Enhance',
        'description' => 'Sharpen, brighten, and clean up your image',
    ],

    'make_professional' => [
        'cost' => 2,
        'variants' => 1,
        'label' => 'Make Professional',
        'description' => 'Transform into a polished, professional portrait',
    ],

    'headshot' => [
        'cost' => 6,
        'variants' => 4,
        'label' => 'AI Headshot',
        'description' => 'Generate 4 professional headshot variants',
    ],

    'background' => [
        'cost' => 2,
        'variants' => 1,
        'label' => 'Background Changer',
        'description' => 'Replace background with a new scene',
        'background_types' => ['studio', 'office', 'outdoor', 'abstract'],
    ],

    'outfit' => [
        'cost' => 3,
        'variants' => 4,
        'label' => 'Outfit Suggestions',
        'description' => 'See yourself in 4 different styled outfits',
    ],
];
