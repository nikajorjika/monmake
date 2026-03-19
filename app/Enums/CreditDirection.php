<?php

namespace App\Enums;

enum CreditDirection: string
{
    case Debit = 'debit';
    case Credit = 'credit';
}
