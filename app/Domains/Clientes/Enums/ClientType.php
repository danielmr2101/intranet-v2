<?php

namespace App\Domains\Clientes\Enums;

enum ClientType: string
{
    case Individual = 'individual';
    case Company = 'company';

    public function label(): string
    {
        return match ($this) {
            self::Individual => 'Persona Física',
            self::Company => 'Empresa',
        };
    }
}
