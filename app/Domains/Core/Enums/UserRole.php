<?php

namespace App\Domains\Core\Enums;

enum UserRole: string
{
    case SuperAdmin = 'super_admin';
    case HrAdmin = 'hr_admin';
    case TeamLead = 'team_lead';
    case Collaborator = 'collaborator';
    case Reception = 'reception';

    public function label(): string
    {
        return match ($this) {
            self::SuperAdmin => 'Super Admin / Dirección',
            self::HrAdmin => 'RRHH / Administración',
            self::TeamLead => 'Abogado Líder',
            self::Collaborator => 'Colaborador',
            self::Reception => 'Recepción',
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
