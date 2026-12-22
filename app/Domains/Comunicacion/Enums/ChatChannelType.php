<?php

namespace App\Domains\Comunicacion\Enums;

enum ChatChannelType: string
{
    case General = 'general';
    case Team = 'team';
    case Direct = 'direct';

    public function label(): string
    {
        return match ($this) {
            self::General => 'General',
            self::Team => 'Equipo',
            self::Direct => 'Mensaje directo',
        };
    }
}
