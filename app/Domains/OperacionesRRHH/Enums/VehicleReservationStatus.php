<?php

namespace App\Domains\OperacionesRRHH\Enums;

enum VehicleReservationStatus: string
{
    case Reserved = 'reserved';
    case CheckedOut = 'checked_out';
    case Completed = 'completed';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Reserved => 'Reservado',
            self::CheckedOut => 'En uso',
            self::Completed => 'Devuelto',
            self::Cancelled => 'Cancelado',
        };
    }

    /**
     * @return list<string>
     */
    public static function activeValues(): array
    {
        return [
            self::Reserved->value,
            self::CheckedOut->value,
        ];
    }
}
