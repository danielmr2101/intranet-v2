<?php

namespace App\Domains\Proyectos\Enums;

enum TaskStatus: string
{
    case Pending = 'pending';
    case InProgress = 'in_progress';
    case InReview = 'in_review';
    case Completed = 'completed';
    case Blocked = 'blocked';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Pendiente',
            self::InProgress => 'En curso',
            self::InReview => 'En revisión',
            self::Completed => 'Completada',
            self::Blocked => 'Bloqueada',
        };
    }
}
