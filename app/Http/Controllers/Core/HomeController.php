<?php

namespace App\Http\Controllers\Core;

use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Agenda\Models\Appointment;
use App\Domains\Clientes\Models\Client;
use App\Domains\Comunicacion\Services\DailyQuoteService;
use App\Domains\Core\Enums\UserRole;
use App\Domains\OperacionesRRHH\Enums\ExpenseStatus;
use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Domains\Proyectos\Enums\TaskStatus;
use App\Domains\Proyectos\Models\TeamTask;
use App\Http\Controllers\Controller;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(Request $request, DailyQuoteService $dailyQuoteService): Response
    {
        $user = $request->user();
        $today = CarbonImmutable::today();
        $quote = $dailyQuoteService->forToday();

        // 1. Citas de hoy
        $appointmentsQuery = Appointment::query()
            ->whereDate('starts_at', $today->toDateString())
            ->where('status', '!=', AppointmentStatus::Cancelled->value)
            ->with(['room:id,name', 'lawyer:id,name'])
            ->orderBy('starts_at');

        if ($user->role === UserRole::Collaborator) {
            $appointmentsQuery->where(function ($q) use ($user) {
                $q->where('lawyer_id', $user->id);
                if ($user->team_id !== null) {
                    $q->orWhere('team_id', $user->team_id);
                }
            });
        }

        $todayAppointments = $appointmentsQuery
            ->limit(5)
            ->get()
            ->map(fn (Appointment $a) => [
                'id' => $a->id,
                'title' => $a->title,
                'client_name' => $a->client_name,
                'time_label' => $a->starts_at?->format('H:i'),
                'status_label' => $a->status->label(),
                'room' => $a->room?->name,
            ])
            ->values();

        // 2. Mis actividades pendientes (Mi Equipo)
        $myTasks = TeamTask::query()
            ->where('assignee_id', $user->id)
            ->where('status', '!=', TaskStatus::Completed->value)
            ->with('project:id,name')
            ->orderBy('end_date')
            ->limit(5)
            ->get()
            ->map(fn (TeamTask $t) => [
                'id' => $t->id,
                'title' => $t->title,
                'project_name' => $t->project?->name,
                'status_label' => $t->status->label(),
                'progress' => $t->progress,
                'end_date' => $t->end_date->format('Y-m-d'),
                'is_overdue' => $t->end_date->lt($today),
            ])
            ->values();

        // 3. Aprobaciones pendientes (Líder o RRHH/Admin)
        $pendingLeaves = 0;
        $pendingExpenses = 0;

        if ($user->isHrOrAdmin()) {
            $pendingLeaves = LeaveRequest::query()->where('status', LeaveStatus::PendingHr->value)->count();
            $pendingExpenses = ExpenseRequest::query()->where('status', ExpenseStatus::PendingHr->value)->count();
        } elseif ($user->role === UserRole::TeamLead) {
            $ledTeamIds = $user->ledTeams()->pluck('id')->all();
            if ($user->team_id !== null) {
                $ledTeamIds[] = $user->team_id;
            }
            $ledTeamIds = array_values(array_unique($ledTeamIds));

            if (! empty($ledTeamIds)) {
                $pendingLeaves = LeaveRequest::query()
                    ->where('status', LeaveStatus::PendingLeader->value)
                    ->whereHas('user', fn ($q) => $q->whereIn('team_id', $ledTeamIds))
                    ->count();
                $pendingExpenses = ExpenseRequest::query()
                    ->where('status', ExpenseStatus::PendingLeader->value)
                    ->whereHas('user', fn ($q) => $q->whereIn('team_id', $ledTeamIds))
                    ->count();
            }
        }

        // 4. Felicitaciones de clientes hoy
        $todayCelebrations = Client::query()
            ->visibleTo($user)
            ->where('is_active', true)
            ->whereNotNull('special_date')
            ->get()
            ->filter(fn (Client $c) => $c->daysUntilSpecialDate($today) === 0)
            ->map(fn (Client $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'tier_label' => $c->tier->label(),
                'special_date_label' => $c->special_date_label ?: 'Cumpleaños',
                'congratulated_this_year' => $c->last_congratulated_year === $today->year,
            ])
            ->values();

        return Inertia::render('Home', [
            'appName' => config('app.name', 'Intranet v2'),
            'modules' => [
                'Core',
                'Agenda',
                'Recepcion',
                'Comunicacion',
                'OperacionesRRHH',
                'Documentos',
                'Reportes',
                'Proyectos',
                'Clientes',
            ],
            'dailyQuote' => $quote ? [
                'id' => $quote->id,
                'quote' => $quote->quote,
                'author' => $quote->author,
            ] : null,
            'dashboard' => [
                'today_appointments' => $todayAppointments,
                'my_tasks' => $myTasks,
                'pending_approvals' => [
                    'leaves' => $pendingLeaves,
                    'expenses' => $pendingExpenses,
                    'total' => $pendingLeaves + $pendingExpenses,
                ],
                'today_celebrations' => $todayCelebrations,
            ],
        ]);
    }
}
