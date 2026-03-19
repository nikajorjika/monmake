<?php

namespace App\ValueObjects;

final class CreditPackage
{
    public function __construct(
        public readonly string $id,
        public readonly int $credits,
        public readonly int $priceCents,
        public readonly string $label,
        public readonly ?string $stripePriceId,
    ) {}

    public static function fromConfig(array $data): self
    {
        return new self(
            id: $data['id'],
            credits: $data['credits'],
            priceCents: $data['price_cents'],
            label: $data['label'],
            stripePriceId: $data['stripe_price_id'] ?? null,
        );
    }

    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'credits' => $this->credits,
            'price_cents' => $this->priceCents,
            'label' => $this->label,
        ];
    }
}
