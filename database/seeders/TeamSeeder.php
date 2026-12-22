<?php

namespace Database\Seeders;

use App\Domains\Core\Actions\SaveTeamAction;
use App\Domains\Core\Models\Area;
use App\Domains\Core\Models\Position;
use App\Domains\Core\Models\Team;
use App\Models\User;
use Illuminate\Database\Seeder;

class TeamSeeder extends Seeder
{
    /**
     * Seed initial legal teams as single source of truth.
     */
    public function run(): void
    {
        $action = app(SaveTeamAction::class);

        $admin = User::query()->where('email', 'admin@intranet.local')->first();
        $hr = User::query()->where('email', 'rrhh@intranet.local')->first();
        $lead = User::query()->where('email', 'lider@intranet.local')->first();
        $collaborator = User::query()->where('email', 'colaborador@intranet.local')->first();
        $reception = User::query()->where('email', 'recepcion@intranet.local')->first();

        $corporativo = Area::query()->where('name', 'Corporativo')->first();
        $litigio = Area::query()->where('name', 'Litigio')->first();
        $laboral = Area::query()->where('name', 'Laboral')->first();
        $adminArea = Area::query()->where('name', 'Administración y RRHH')->first();

        $socioPos = Position::query()->where('name', 'Socio Director')->first();
        $liderPos = Position::query()->where('name', 'Abogado Líder')->first();
        $seniorPos = Position::query()->where('name', 'Abogado Senior')->first();
        $rrhhPos = Position::query()->where('name', 'Coordinador de RRHH')->first();
        $recepPos = Position::query()->where('name', 'Recepcionista')->first();

        if ($admin) {
            $admin->update([
                'area_id' => $corporativo?->id,
                'position_id' => $socioPos?->id,
                'manager_id' => null,
            ]);
        }

        if ($hr && $admin) {
            $hr->update([
                'area_id' => $adminArea?->id,
                'position_id' => $rrhhPos?->id,
                'manager_id' => $admin->id,
            ]);
        }

        if ($lead && $admin) {
            $lead->update([
                'area_id' => $corporativo?->id,
                'position_id' => $liderPos?->id,
                'manager_id' => $admin->id,
            ]);
        }

        if ($collaborator && $lead) {
            $collaborator->update([
                'area_id' => $corporativo?->id,
                'position_id' => $seniorPos?->id,
                'manager_id' => $lead->id,
            ]);
        }

        if ($reception && $hr) {
            $reception->update([
                'area_id' => $adminArea?->id,
                'position_id' => $recepPos?->id,
                'manager_id' => $hr->id,
            ]);
        }

        $teams = [
            [
                'name' => 'Equipo Corporativo',
                'description' => 'Asesoría societaria, contratos y M&A',
                'area_id' => $corporativo?->id,
                'lead_id' => $lead?->id,
                'color' => '#2563eb',
                'member_ids' => array_values(array_filter([$lead?->id, $collaborator?->id])),
            ],
            [
                'name' => 'Equipo Litigio',
                'description' => 'Controversias civiles, mercantiles y amparo',
                'area_id' => $litigio?->id,
                'lead_id' => null,
                'color' => '#7c3aed',
                'member_ids' => [],
            ],
            [
                'name' => 'Equipo Laboral',
                'description' => 'Consultoría y litigio laboral',
                'area_id' => $laboral?->id,
                'lead_id' => null,
                'color' => '#059669',
                'member_ids' => [],
            ],
        ];

        foreach ($teams as $data) {
            $existing = Team::query()->where('name', $data['name'])->first();
            $action->execute($data, $existing);
        }
    }
}
