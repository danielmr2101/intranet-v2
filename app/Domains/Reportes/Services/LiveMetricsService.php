<?php

namespace App\Domains\Reportes\Services;

use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Agenda\Models\Appointment;
use App\Domains\Clientes\Enums\ClientTier;
use App\Domains\Clientes\Models\Client;
use App\Domains\Core\Models\Team;
use App\Domains\Documentos\Models\Document;
use App\Domains\OperacionesRRHH\Enums\ExpenseStatus;
use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Domains\OperacionesRRHH\Models\VehicleReservation;
use App\Domains\Proyectos\Models\TeamProject;
use App\Domains\Recepcion\Models\AppointmentSurvey;
use App\Domains\Recepcion\Models\IncomingCall;
use App\Models\User;

class LiveMetricsService
{
    /**
     * Gather real-time operational and organizational metrics from the database.
     *
     * @return array<string, mixed>
     */
    public function gather(): array
    {
        $appointmentsByStatus = collect(AppointmentStatus::cases())->map(fn (AppointmentStatus $s): array => [
            'key' => $s->value,
            'label' => $s->label(),
            'count' => Appointment::query()->where('status', $s->value)->count(),
        ])->values()->all();

        $appointmentsByTeam = Team::query()
            ->active()
            ->orderBy('name')
            ->get(['id', 'name', 'color'])
            ->map(fn (Team $t): array => [
                'name' => $t->name,
                'color' => $t->color,
                'count' => Appointment::query()->where('team_id', $t->id)->count(),
            ])
            ->values()
            ->all();

        $surveyCount = AppointmentSurvey::query()->count();
        $avgOverall = $surveyCount > 0 ? round((float) AppointmentSurvey::query()->avg('overall_rating'), 2) : 0.0;
        $avgAttention = $surveyCount > 0 ? round((float) AppointmentSurvey::query()->avg('attention_rating'), 2) : 0.0;
        $avgWait = $surveyCount > 0 ? round((float) AppointmentSurvey::query()->avg('wait_time_rating'), 2) : 0.0;

        $projectsByTeam = Team::query()
            ->active()
            ->orderBy('name')
            ->get(['id', 'name', 'color'])
            ->map(function (Team $t): array {
                $teamProjects = TeamProject::query()
                    ->where('team_id', $t->id)
                    ->with('tasks:id,project_id,progress')
                    ->get();

                return [
                    'name' => $t->name,
                    'color' => $t->color,
                    'projects_count' => $teamProjects->count(),
                    'avg_progress' => $teamProjects->isNotEmpty()
                        ? (int) round($teamProjects->avg(fn (TeamProject $p) => $p->progressPercent()))
                        : 0,
                ];
            })
            ->values()
            ->all();

        $clientsByTier = collect(ClientTier::cases())->map(fn (ClientTier $tier): array => [
            'key' => $tier->value,
            'label' => $tier->label(),
            'count' => Client::query()->where('is_active', true)->where('tier', $tier->value)->count(),
        ])->values()->all();

        return [
            'generated_at' => now()->format('d/m/Y H:i'),
            'kpis' => [
                'active_users' => User::query()->where('is_active', true)->count(),
                'active_teams' => Team::query()->active()->count(),
                'appointments_total' => Appointment::query()->count(),
                'appointments_today' => Appointment::query()->whereDate('starts_at', today())->count(),
                'calls_total' => IncomingCall::query()->count(),
                'documents_total' => Document::query()->count(),
                'fleet_reservations_total' => VehicleReservation::query()->count(),
                'projects_total' => TeamProject::query()->count(),
                'clients_vip_total' => Client::query()->where('is_active', true)->where('tier', ClientTier::Vip->value)->count(),
            ],
            'appointments_by_status' => $appointmentsByStatus,
            'appointments_by_team' => $appointmentsByTeam,
            'projects_by_team' => $projectsByTeam,
            'clients_by_tier' => $clientsByTier,
            'satisfaction' => [
                'surveys_count' => $surveyCount,
                'overall_avg' => $avgOverall,
                'attention_avg' => $avgAttention,
                'wait_time_avg' => $avgWait,
            ],
            'hr' => [
                'leaves_pending' => LeaveRequest::query()
                    ->whereIn('status', [LeaveStatus::PendingLeader->value, LeaveStatus::PendingHr->value])
                    ->count(),
                'leaves_approved' => LeaveRequest::query()->where('status', LeaveStatus::Approved->value)->count(),
                'expenses_requested_sum' => round((float) ExpenseRequest::query()->sum('requested_amount'), 2),
                'expenses_settled_count' => ExpenseRequest::query()->where('status', ExpenseStatus::Settled->value)->count(),
            ],
        ];
    }
}
