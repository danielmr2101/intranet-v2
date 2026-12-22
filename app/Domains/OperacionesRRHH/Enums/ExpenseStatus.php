<?php

namespace App\Domains\OperacionesRRHH\Enums;

enum ExpenseStatus: string
{
    case PendingLeader = 'pending_leader';
    case PendingHr = 'pending_hr';
    case Approved = 'approved';
    case InVerification = 'in_verification';
    case Settled = 'settled';
    case Rejected = 'rejected';

    public function label(): string
    {
        return match ($this) {
            self::PendingLeader => 'Pendiente Líder',
            self::PendingHr => 'Pendiente RRHH',
            self::Approved => 'Aprobada · Por comprobar',
            self::InVerification => 'En comprobación',
            self::Settled => 'Comprobada',
            self::Rejected => 'Rechazada',
        };
    }
}
