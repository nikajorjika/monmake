<?php

use App\Enums\ToolType;

it('returns credit cost from config for each tool', function () {
    config([
        'tools.enhance.cost' => 1,
        'tools.make_professional.cost' => 2,
        'tools.headshot.cost' => 6,
        'tools.background.cost' => 2,
        'tools.outfit.cost' => 3,
    ]);

    expect(ToolType::Enhance->creditCost())->toBe(1)
        ->and(ToolType::MakeProfessional->creditCost())->toBe(2)
        ->and(ToolType::Headshot->creditCost())->toBe(6)
        ->and(ToolType::Background->creditCost())->toBe(2)
        ->and(ToolType::Outfit->creditCost())->toBe(3);
});

it('returns variant count from config', function () {
    config([
        'tools.enhance.variants' => 1,
        'tools.headshot.variants' => 4,
        'tools.outfit.variants' => 4,
    ]);

    expect(ToolType::Enhance->variantCount())->toBe(1)
        ->and(ToolType::Headshot->variantCount())->toBe(4)
        ->and(ToolType::Outfit->variantCount())->toBe(4);
});

it('identifies multi-variant tools correctly', function () {
    config(['tools.headshot.variants' => 4, 'tools.enhance.variants' => 1]);

    expect(ToolType::Headshot->isMultiVariant())->toBeTrue()
        ->and(ToolType::Enhance->isMultiVariant())->toBeFalse();
});

it('can be created from string value', function () {
    expect(ToolType::from('headshot'))->toBe(ToolType::Headshot)
        ->and(ToolType::from('background'))->toBe(ToolType::Background)
        ->and(ToolType::from('outfit'))->toBe(ToolType::Outfit);
});
