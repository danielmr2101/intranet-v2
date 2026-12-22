<?php

use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Models\Team;
use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\Proyectos\Models\TeamMilestone;
use App\Domains\Proyectos\Models\TeamProject;
use App\Domains\Proyectos\Models\TeamTask;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;

uses(RefreshDatabase::class);

it('redirects guests when accessing mi-equipo', function () {
    $this->get('/mi-equipo')->assertRedirect('/login');
});

it('allows team lead to create projects, tasks with notification, and milestones', function () {
    Notification::fake();

    $lead = User::factory()->create(['role' => UserRole::TeamLead]);
    $member = User::factory()->create(['role' => UserRole::Collaborator]);

    $team = Team::query()->create([
        'name' => 'Equipo Corporativo',
        'slug' => 'equipo-corporativo',
        'lead_id' => $lead->id,
        'color' => '#0f2744',
        'is_active' => true,
    ]);

    $lead->update(['team_id' => $team->id]);
    $member->update(['team_id' => $team->id]);

    $this->actingAs($lead)
        ->post('/mi-equipo/proyectos', [
            'team_id' => $team->id,
            'name' => 'Auditoría Legal Q1',
            'goal' => 'Revisar 100% de contratos vigentes',
            'priority' => 'high',
            'status' => 'active',
            'start_date' => '2026-12-20',
            'end_date' => '2026-12-30',
        ])
        ->assertRedirect();

    $project = TeamProject::query()->where('name', 'Auditoría Legal Q1')->firstOrFail();

    $this->actingAs($lead)
        ->post("/mi-equipo/proyectos/{$project->id}/actividades", [
            'title' => 'Revisar contratos laborales',
            'assignee_id' => $member->id,
            'status' => 'in_progress',
            'progress' => 40,
            'start_date' => '2026-12-21',
            'end_date' => '2026-12-26',
        ])
        ->assertRedirect();

    Notification::assertSentTo($member, IntranetNotification::class);

    $this->actingAs($lead)
        ->post("/mi-equipo/proyectos/{$project->id}/hitos", [
            'title' => 'Entrega de informe final',
            'due_date' => '2026-12-29',
        ])
        ->assertRedirect();

    $milestone = TeamMilestone::query()->where('project_id', $project->id)->firstOrFail();
    expect($milestone->is_completed)->toBeFalse();

    $this->actingAs($lead)
        ->post("/mi-equipo/hitos/{$milestone->id}/toggle")
        ->assertRedirect();

    expect($milestone->fresh()->is_completed)->toBeTrue();
});

it('prevents collaborator from creating projects but lets them update assigned task progress', function () {
    $lead = User::factory()->create(['role' => UserRole::TeamLead]);
    $member = User::factory()->create(['role' => UserRole::Collaborator]);

    $team = Team::query()->create([
        'name' => 'Equipo Litigio',
        'slug' => 'equipo-litigio',
        'lead_id' => $lead->id,
        'color' => '#16365d',
        'is_active' => true,
    ]);

    $lead->update(['team_id' => $team->id]);
    $member->update(['team_id' => $team->id]);

    $project = TeamProject::query()->create([
        'team_id' => $team->id,
        'name' => 'Amparo Administrativo',
        'priority' => 'medium',
        'status' => 'active',
        'start_date' => '2026-12-20',
        'end_date' => '2026-12-28',
        'created_by' => $lead->id,
    ]);

    $task = TeamTask::query()->create([
        'project_id' => $project->id,
        'assignee_id' => $member->id,
        'title' => 'Redactar demanda',
        'status' => 'in_progress',
        'progress' => 25,
        'start_date' => '2026-12-21',
        'end_date' => '2026-12-24',
        'created_by' => $lead->id,
    ]);

    $this->actingAs($member)
        ->post('/mi-equipo/proyectos', [
            'team_id' => $team->id,
            'name' => 'Proyecto no autorizado',
            'priority' => 'low',
            'status' => 'active',
            'start_date' => '2026-12-20',
            'end_date' => '2026-12-25',
        ])
        ->assertForbidden();

    $this->actingAs($member)
        ->post("/mi-equipo/actividades/{$task->id}/avance", [
            'status' => 'completed',
            'progress' => 80,
        ])
        ->assertRedirect();

    $task->refresh();
    expect($task->status->value)->toBe('completed');
    expect($task->progress)->toBe(100);
    expect($project->fresh()->progressPercent())->toBe(100);
});
