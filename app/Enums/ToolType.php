<?php

namespace App\Enums;

enum ToolType: string
{
    case Enhance = 'enhance';
    case MakeProfessional = 'make_professional';
    case Headshot = 'headshot';
    case Background = 'background';
    case Outfit = 'outfit';

    public function label(): string
    {
        return match ($this) {
            self::Enhance => 'Enhance',
            self::MakeProfessional => 'Make Professional',
            self::Headshot => 'AI Headshot',
            self::Background => 'Background Changer',
            self::Outfit => 'Outfit Suggestions',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Enhance => 'Sharpen, brighten, and clean up your image',
            self::MakeProfessional => 'Transform into a polished, professional portrait',
            self::Headshot => 'Generate 4 professional headshot variants',
            self::Background => 'Replace background with a new scene',
            self::Outfit => 'See yourself in 4 different styled outfits',
        };
    }

    public function creditCost(): int
    {
        return (int) config("tools.{$this->value}.cost", 1);
    }

    public function variantCount(): int
    {
        return (int) config("tools.{$this->value}.variants", 1);
    }

    public function isMultiVariant(): bool
    {
        return $this->variantCount() > 1;
    }
}
