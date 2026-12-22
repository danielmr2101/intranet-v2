<?php

use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Models\AuditLog;
use App\Domains\Core\Models\Team;
use App\Domains\Reportes\Services\LiveMetricsService;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('records audit logs for projects and clients and gathers analytics metrics', function () {
    $admin = User::factory()->create(['role' => UserRole::SuperAdmin]);

    $team = Team::query()->create([
        'name' => 'Equipo Corporativo',
        'slug' => 'equipo-corporativo',
        'lead_id' => $admin->id,
        'color' => '#0f2744',
        'is_active' => true,
    ]);

    $this->actingAs($admin)
        ->post('/mi-equipo/proyectos', [
            'team_id' => $team->id,
            'name' => 'Proyecto Auditado',
            'priority' => 'high',
            'status' => 'active',
            'start_date' => today()->toDateString(),
            'end_date' => today()->addDays(5)->toDateString(),
        ])
        ->assertRedirect();

    $this->actingAs($admin)
        ->post('/clientes', [
            'name' => 'Cliente Auditado VIP',
            'type' => 'company',
            'tier' => 'vip',
            'team_id' => $team->id,
        ])
        ->assertRedirect();

    expect(AuditLog::query()->where('action', 'projects.created')->exists())->toBeTrue();
    expect(AuditLog::query()->where('action', 'clients.created')->exists())->toBeTrue();

    $metrics = app(LiveMetricsService::class)->gather();

    expect($metrics['kpis']['projects_total'])->toBe(1);
    expect($metrics['kpis']['clients_vip_total'])->toBe(1);
    expect($metrics['projects_by_team'])->toHaveCount(1);
    expect($metrics['clients_by_tier'])->toHaveCount(4);
});
