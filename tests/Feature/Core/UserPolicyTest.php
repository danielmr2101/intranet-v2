<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;

uses(RefreshDatabase::class);

test('super admin can manage users and roles but cannot delete themselves', function () {
    $admin = User::factory()->superAdmin()->create();
    $target = User::factory()->create();

    expect($admin->can('create', User::class))->toBeTrue();
    expect($admin->can('update', $target))->toBeTrue();
    expect($admin->can('updateRole', $target))->toBeTrue();
    expect($admin->can('delete', $target))->toBeTrue();
    expect($admin->can('delete', $admin))->toBeFalse();
    expect($admin->can('updateRole', $admin))->toBeFalse();
    expect(Gate::forUser($admin)->allows('access-admin'))->toBeTrue();
});

test('hr admin can create and update users but cannot delete or change roles', function () {
    $hr = User::factory()->hrAdmin()->create();
    $target = User::factory()->create();

    expect($hr->can('create', User::class))->toBeTrue();
    expect($hr->can('update', $target))->toBeTrue();
    expect($hr->can('updateRole', $target))->toBeFalse();
    expect($hr->can('delete', $target))->toBeFalse();
    expect(Gate::forUser($hr)->allows('manage-hr'))->toBeTrue();
    expect(Gate::forUser($hr)->allows('access-admin'))->toBeFalse();
});

test('team lead can manage team gate but cannot create or delete users', function () {
    $lead = User::factory()->teamLead()->create();
    $target = User::factory()->create();

    expect($lead->can('viewAny', User::class))->toBeTrue();
    expect($lead->can('create', User::class))->toBeFalse();
    expect($lead->can('update', $target))->toBeFalse();
    expect($lead->can('update', $lead))->toBeTrue();
    expect($lead->can('delete', $target))->toBeFalse();
    expect(Gate::forUser($lead)->allows('manage-team'))->toBeTrue();
    expect(Gate::forUser($lead)->allows('manage-hr'))->toBeFalse();
});

test('collaborator and reception cannot manage users or team gates', function () {
    $collaborator = User::factory()->create();
    $reception = User::factory()->reception()->create();
    $target = User::factory()->create();

    foreach ([$collaborator, $reception] as $user) {
        expect($user->can('viewAny', User::class))->toBeTrue();
        expect($user->can('create', User::class))->toBeFalse();
        expect($user->can('update', $target))->toBeFalse();
        expect($user->can('delete', $target))->toBeFalse();
        expect(Gate::forUser($user)->allows('manage-team'))->toBeFalse();
    }
});
