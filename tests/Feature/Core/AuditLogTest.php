<?php

use App\Domains\Core\Actions\RecordAuditAction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('only super admin can view audit logs', function () {
    $superAdmin = User::factory()->superAdmin()->create();
    $hr = User::factory()->hrAdmin()->create();
    $collaborator = User::factory()->collaborator()->create();

    app(RecordAuditAction::class)->execute($superAdmin, 'system.test', 'Evento de auditoría de prueba');

    $this->actingAs($hr)->get('/auditoria')->assertForbidden();
    $this->actingAs($collaborator)->get('/auditoria')->assertForbidden();

    $this->actingAs($superAdmin)
        ->get('/auditoria')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Core/Audit/Index')
            ->has('logs', 1)
            ->where('logs.0.action', 'system.test')
        );
});
