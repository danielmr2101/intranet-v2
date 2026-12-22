<?php

namespace App\Domains\Recepcion\Enums;

enum CallStatus: string
{
    case Pending = 'pending';
    case Attending = 'attending';
    case Resolved = 'resolved';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Pendiente',
            self::Attending => 'En atención',
            self::Resolved => 'Resuelta',
        };
    }

    /**
     * @return list<string>
     */
    public static function activeValues(): array
    {
        return [
            self::Pending->value,
            self::Attending->value,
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
