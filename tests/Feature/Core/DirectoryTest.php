<?php

use App\Domains\Core\Models\Area;
use App\Domains\Core\Models\Position;
use App\Domains\Core\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing directory', function () {
    $this->get('/directorio')->assertRedirect('/login');
});

test('authenticated users can view directory and nested org tree', function () {
    $director = User::factory()->superAdmin()->create(['name' => 'Director']);
    $lead = User::factory()->teamLead()->create(['name' => 'Líder', 'manager_id' => $director->id]);
    $collab = User::factory()->collaborator()->create(['name' => 'Abogado', 'manager_id' => $lead->id]);

    $this->actingAs($collab)
        ->get('/directorio')
        ->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Core/Directory/Index')
            ->where('canManage', false)
            ->has('users', 3)
            ->has('orgTree', 1)
            ->where('orgTree.0.name', 'Director')
            ->where('orgTree.0.children.0.name', 'Líder')
            ->where('orgTree.0.children.0.children.0.name', 'Abogado')
        );
});

test('hr admin can update user organizational assignment', function () {
    $hr = User::factory()->hrAdmin()->create();
    $manager = User::factory()->teamLead()->create();
    $user = User::factory()->collaborator()->create();

    $area = Area::query()->create(['name' => 'Litigio']);
    $position = Position::query()->create(['name' => 'Abogado Senior', 'area_id' => $area->id]);
    $team = Team::query()->create(['name' => 'Equipo Litigio', 'slug' => 'equipo-litigio']);

    $this->actingAs($hr)
        ->put("/directorio/{$user->id}/organizacion", [
            'area_id' => $area->id,
            'position_id' => $position->id,
            'team_id' => $team->id,
            'manager_id' => $manager->id,
        ])
        ->assertRedirect('/directorio');

    $user->refresh();
    expect($user->area_id)->toBe($area->id);
    expect($user->position_id)->toBe($position->id);
    expect($user->team_id)->toBe($team->id);
    expect($user->manager_id)->toBe($manager->id);
});

test('circular manager hierarchy and self-manager are rejected', function () {
    $admin = User::factory()->superAdmin()->create();
    $userA = User::factory()->create();
    $userB = User::factory()->create(['manager_id' => $userA->id]);

    // Self-manager
    $this->actingAs($admin)
        ->from('/directorio')
        ->put("/directorio/{$userA->id}/organizacion", ['manager_id' => $userA->id])
        ->assertSessionHasErrors('manager_id');

    // Circular: A -> B -> A
    $this->actingAs($admin)
        ->from('/directorio')
        ->put("/directorio/{$userA->id}/organizacion", ['manager_id' => $userB->id])
        ->assertSessionHasErrors('manager_id');
});

test('non-hr roles cannot update user organizational assignment', function () {
    $target = User::factory()->create();

    foreach ([
        User::factory()->collaborator()->create(),
        User::factory()->teamLead()->create(),
        User::factory()->reception()->create(),
    ] as $user) {
        $this->actingAs($user)
            ->put("/directorio/{$target->id}/organizacion", ['manager_id' => null])
            ->assertForbidden();
    }
});
