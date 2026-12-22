<?php

use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Models\AuditLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

test('super admin can create users, change roles and toggle active status', function () {
    $admin = User::factory()->superAdmin()->create();
    $collaborator = User::factory()->collaborator()->create();

    $this->actingAs($collaborator)->get('/usuarios')->assertForbidden();

    $this->actingAs($admin)->post('/usuarios', [
        'name' => 'Nuevo Abogado',
        'email' => 'nuevo@intranet.local',
        'password' => 'secreto123',
        'role' => UserRole::TeamLead->value,
        'vacation_days_balance' => 15,
    ])->assertRedirect();

    $created = User::query()->where('email', 'nuevo@intranet.local')->firstOrFail();
    expect($created->role)->toBe(UserRole::TeamLead);
    expect($created->vacation_days_balance)->toBe(15);

    // Toggle inactive
    $this->actingAs($admin)->post("/usuarios/{$created->id}/estado")->assertRedirect();
    expect($created->fresh()->is_active)->toBeFalse();

    // Cannot deactivate self
    $this->actingAs($admin)->post("/usuarios/{$admin->id}/estado")->assertSessionHas('error');
    expect($admin->fresh()->is_active)->toBeTrue();

    expect(AuditLog::query()->where('action', 'user.created')->exists())->toBeTrue();
    expect(AuditLog::query()->where('action', 'user.status_toggled')->exists())->toBeTrue();
});

test('hr admin cannot assign privileged role on update', function () {
    $hr = User::factory()->hrAdmin()->create();
    $target = User::factory()->collaborator()->create();

    $this->actingAs($hr)->put("/usuarios/{$target->id}", [
        'name' => 'Nombre Editado',
        'email' => $target->email,
        'role' => UserRole::SuperAdmin->value,
    ])->assertRedirect();

    expect($target->fresh()->name)->toBe('Nombre Editado');
    expect($target->fresh()->role)->toBe(UserRole::Collaborator);
});

test('authenticated user can update profile and password validating current password', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->from('/perfil')
        ->put('/perfil', [
            'name' => 'Nombre Nuevo',
            'current_password' => 'wrong-password',
            'password' => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ])
        ->assertSessionHasErrors('current_password');

    $this->actingAs($user)
        ->put('/perfil', [
            'name' => 'Nombre Nuevo',
            'current_password' => 'password',
            'password' => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ])
        ->assertRedirect();

    $user->refresh();
    expect($user->name)->toBe('Nombre Nuevo');
    expect(Hash::check('newpassword123', $user->password))->toBeTrue();
});
