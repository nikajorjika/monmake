<?php

namespace App\Enums;

enum ActionType: string
{
    case Enhance = 'enhance';
    case MakeProfessional = 'make_professional';

    public function label(): string
    {
        return match ($this) {
            self::Enhance => 'Enhance',
            self::MakeProfessional => 'Make Professional',
        };
    }

    public function creditCost(): int
    {
        return match ($this) {
            self::Enhance => 1,
            self::MakeProfessional => 2,
        };
    }
}
