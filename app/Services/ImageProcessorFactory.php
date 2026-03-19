<?php

namespace App\Services;

use App\Contracts\ImageProcessorStrategy;
use App\Enums\ToolType;
use App\Services\Strategies\BackgroundStrategy;
use App\Services\Strategies\EnhanceStrategy;
use App\Services\Strategies\HeadshotStrategy;
use App\Services\Strategies\MakeProStrategy;
use App\Services\Strategies\OutfitStrategy;
use Illuminate\Contracts\Container\Container;
use InvalidArgumentException;

class ImageProcessorFactory
{
    public function __construct(private readonly Container $container) {}

    public function make(ToolType $toolType): ImageProcessorStrategy
    {
        return match ($toolType) {
            ToolType::Enhance => $this->container->make(EnhanceStrategy::class),
            ToolType::MakeProfessional => $this->container->make(MakeProStrategy::class),
            ToolType::Headshot => $this->container->make(HeadshotStrategy::class),
            ToolType::Background => $this->container->make(BackgroundStrategy::class),
            ToolType::Outfit => $this->container->make(OutfitStrategy::class),
            default => throw new InvalidArgumentException("No strategy registered for tool type: {$toolType->value}"),
        };
    }
}
