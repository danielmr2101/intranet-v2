<?php

namespace App\Domains\Proyectos\Enums;

enum ProjectStatus: string
{
    case Planned = 'planned';
    case Active = 'active';
    case Completed = 'completed';
    case OnHold = 'on_hold';

    public function label(): string
    {
        return match ($this) {
            self::Planned => 'Planeado',
            self::Active => 'En curso',
            self::Completed => 'Completado',
            self::OnHold => 'En pausa',
        };
    }
}
