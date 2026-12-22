<?php

use App\Domains\Agenda\Models\Appointment;
use App\Domains\Clientes\Models\Client;
use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Models\Team;
use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Enums\LeaveType;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Domains\Proyectos\Models\TeamProject;
use App\Domains\Proyectos\Models\TeamTask;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

it('renders live dashboard metrics on home for authenticated team lead', function () {
    $lead = User::factory()->create(['role' => UserRole::TeamLead]);
    $member = User::factory()->create(['role' => UserRole::Collaborator]);

    $team = Team::query()->create([
        'name' => 'Equipo Fiscal',
        'slug' => 'equipo-fiscal',
        'lead_id' => $lead->id,
        'color' => '#0f2744',
        'is_active' => true,
    ]);
    $lead->update(['team_id' => $team->id]);
    $member->update(['team_id' => $team->id]);

    Appointment::query()->create([
        'title' => 'Audiencia Matutina',
        'client_name' => 'Cliente VIP',
        'team_id' => $team->id,
        'lawyer_id' => $lead->id,
        'starts_at' => now()->setTime(11, 0),
        'ends_at' => now()->setTime(12, 0),
        'status' => 'scheduled',
        'created_by' => $lead->id,
    ]);

    $project = TeamProject::query()->create([
        'team_id' => $team->id,
        'name' => 'Cierre Fiscal',
        'priority' => 'high',
        'status' => 'active',
        'start_date' => today()->toDateString(),
        'end_date' => today()->addDays(5)->toDateString(),
        'created_by' => $lead->id,
    ]);

    TeamTask::query()->create([
        'project_id' => $project->id,
        'assignee_id' => $lead->id,
        'title' => 'Revisar dictamen',
        'status' => 'in_progress',
        'progress' => 50,
        'start_date' => today()->toDateString(),
        'end_date' => today()->addDays(2)->toDateString(),
        'created_by' => $lead->id,
    ]);

    LeaveRequest::query()->create([
        'user_id' => $member->id,
        'type' => LeaveType::Vacation,
        'start_date' => today()->addDays(5)->toDateString(),
        'end_date' => today()->addDays(6)->toDateString(),
        'days_count' => 2,
        'status' => LeaveStatus::PendingLeader,
    ]);

    Client::query()->create([
        'name' => 'Doña Elena',
        'type' => 'individual',
        'tier' => 'vip',
        'team_id' => $team->id,
        'special_date' => today()->toDateString(),
        'special_date_label' => 'Cumpleaños',
        'created_by' => $lead->id,
    ]);

    $this->actingAs($lead)
        ->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Home')
            ->has('dashboard.today_appointments', 1)
            ->has('dashboard.my_tasks', 1)
            ->where('dashboard.pending_approvals.total', 1)
            ->has('dashboard.today_celebrations', 1)
        );
});
