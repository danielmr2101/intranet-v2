<?php

namespace App\Domains\Clientes\Enums;

enum ClientTier: string
{
    case Vip = 'vip';
    case Corporate = 'corporate';
    case Frequent = 'frequent';
    case Standard = 'standard';

    public function label(): string
    {
        return match ($this) {
            self::Vip => 'VIP',
            self::Corporate => 'Corporativo',
            self::Frequent => 'Frecuente',
            self::Standard => 'Estándar',
        };
    }
}
