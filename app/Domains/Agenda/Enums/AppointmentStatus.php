<?php

namespace App\Domains\Agenda\Enums;

enum AppointmentStatus: string
{
    case Scheduled = 'scheduled';
    case InReception = 'in_reception';
    case InRoom = 'in_room';
    case Completed = 'completed';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Scheduled => 'Programada',
            self::InReception => 'En recepción',
            self::InRoom => 'En sala',
            self::Completed => 'Finalizada',
            self::Cancelled => 'Cancelada',
        };
    }

    /**
     * Statuses that occupy a room, team, or lawyer slot.
     *
     * @return list<string>
     */
    public static function activeValues(): array
    {
        return [
            self::Scheduled->value,
            self::InReception->value,
            self::InRoom->value,
        ];
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
