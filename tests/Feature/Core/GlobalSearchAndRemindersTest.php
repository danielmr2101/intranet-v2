<?php

use App\Domains\Clientes\Models\Client;
use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Models\Team;
use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\Proyectos\Models\TeamProject;
use App\Domains\Proyectos\Models\TeamTask;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;

uses(RefreshDatabase::class);

it('searches visible clients, users and projects via global search', function () {
    $teamA = Team::query()->create([
        'name' => 'Equipo Alpha',
        'slug' => 'equipo-alpha',
        'color' => '#0f2744',
        'is_active' => true,
    ]);
    $teamB = Team::query()->create([
        'name' => 'Equipo Beta',
        'slug' => 'equipo-beta',
        'color' => '#16365d',
        'is_active' => true,
    ]);

    $userA = User::factory()->create(['role' => UserRole::Collaborator, 'team_id' => $teamA->id]);

    Client::query()->create([
        'name' => 'Corporativo Solaris',
        'type' => 'company',
        'tier' => 'vip',
        'team_id' => $teamA->id,
        'created_by' => $userA->id,
    ]);

    Client::query()->create([
        'name' => 'Corporativo Privado B',
        'type' => 'company',
        'tier' => 'standard',
        'team_id' => $teamB->id,
        'created_by' => $userA->id,
    ]);

    TeamProject::query()->create([
        'team_id' => $teamA->id,
        'name' => 'Proyecto Solaris',
        'priority' => 'high',
        'status' => 'active',
        'start_date' => today()->toDateString(),
        'end_date' => today()->addDays(4)->toDateString(),
        'created_by' => $userA->id,
    ]);

    $this->actingAs($userA)
        ->getJson('/buscar?q=Solaris')
        ->assertOk()
        ->assertJsonCount(2, 'results');

    $this->actingAs($userA)
        ->getJson('/buscar?q=Privado')
        ->assertOk()
        ->assertJsonCount(0, 'results');
});

it('dispatches daily reminders for client birthdays and tasks due soon', function () {
    Notification::fake();

    $reception = User::factory()->create(['role' => UserRole::Reception]);
    $lawyer = User::factory()->create(['role' => UserRole::Collaborator]);
    $team = Team::query()->create([
        'name' => 'Equipo Legal',
        'slug' => 'equipo-legal',
        'color' => '#0f2744',
        'is_active' => true,
    ]);
    $lawyer->update(['team_id' => $team->id]);

    Client::query()->create([
        'name' => 'Don Carlos VIP',
        'type' => 'individual',
        'tier' => 'vip',
        'team_id' => $team->id,
        'responsible_id' => $lawyer->id,
        'special_date' => today()->toDateString(),
        'special_date_label' => 'Cumpleaños',
        'created_by' => $lawyer->id,
    ]);

    $project = TeamProject::query()->create([
        'team_id' => $team->id,
        'name' => 'Demanda Mercantil',
        'priority' => 'high',
        'status' => 'active',
        'start_date' => today()->subDays(2)->toDateString(),
        'end_date' => today()->addDays(3)->toDateString(),
        'created_by' => $lawyer->id,
    ]);

    TeamTask::query()->create([
        'project_id' => $project->id,
        'assignee_id' => $lawyer->id,
        'title' => 'Presentar pruebas',
        'status' => 'in_progress',
        'progress' => 60,
        'start_date' => today()->toDateString(),
        'end_date' => today()->addDay()->toDateString(),
        'created_by' => $lawyer->id,
    ]);

    $this->artisan('intranet:daily-reminders')->assertSuccessful();

    Notification::assertSentTo($reception, IntranetNotification::class);
    Notification::assertSentTo($lawyer, IntranetNotification::class);
});
