<?php

namespace App\Domains\OperacionesRRHH\Enums;

enum LeaveStatus: string
{
    case PendingLeader = 'pending_leader';
    case PendingHr = 'pending_hr';
    case Approved = 'approved';
    case Rejected = 'rejected';

    public function label(): string
    {
        return match ($this) {
            self::PendingLeader => 'Pendiente Líder',
            self::PendingHr => 'Pendiente RRHH',
            self::Approved => 'Aprobada',
            self::Rejected => 'Rechazada',
        };
    }

    /**
     * @return list<string>
     */
    public static function activeValues(): array
    {
        return [
            self::PendingLeader->value,
            self::PendingHr->value,
            self::Approved->value,
        ];
    }
}
