<?php

namespace App\Domains\OperacionesRRHH\Enums;

enum LeaveType: string
{
    case Vacation = 'vacation';
    case PersonalLeave = 'personal_leave';
    case MedicalLeave = 'medical_leave';

    public function label(): string
    {
        return match ($this) {
            self::Vacation => 'Vacaciones',
            self::PersonalLeave => 'Permiso personal',
            self::MedicalLeave => 'Permiso médico',
        };
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
