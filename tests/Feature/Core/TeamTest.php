<?php

use App\Domains\Core\Models\Area;
use App\Domains\Core\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing teams', function () {
    $this->get('/equipos')->assertRedirect('/login');
});

test('authenticated users can view teams page', function () {
    $user = User::factory()->collaborator()->create();

    $this->actingAs($user)
        ->get('/equipos')
        ->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Core/Teams/Index')
            ->where('canManage', false)
            ->has('teams')
            ->has('users')
            ->has('areas')
        );
});

test('hr admin can create, update members and delete a team', function () {
    $hr = User::factory()->hrAdmin()->create();
    $lead = User::factory()->teamLead()->create();
    $memberA = User::factory()->collaborator()->create();
    $memberB = User::factory()->collaborator()->create();
    $area = Area::query()->create(['name' => 'Fiscal']);

    // Create team (lead is automatically synced into team members)
    $this->actingAs($hr)
        ->post('/equipos', [
            'name' => 'Equipo Fiscal',
            'description' => 'Planeación y litigio fiscal',
            'lead_id' => $lead->id,
            'area_id' => $area->id,
            'color' => '#059669',
            'member_ids' => [$memberA->id],
        ])
        ->assertRedirect('/equipos');

    $team = Team::query()->where('name', 'Equipo Fiscal')->firstOrFail();

    expect($lead->fresh()->team_id)->toBe($team->id);
    expect($memberA->fresh()->team_id)->toBe($team->id);
    expect($memberB->fresh()->team_id)->toBeNull();
    expect($lead->fresh()->sameTeamAs($memberA->fresh()))->toBeTrue();
    expect($lead->fresh()->sameTeamAs($memberB->fresh()))->toBeFalse();

    // Update team: swap memberA for memberB
    $this->actingAs($hr)
        ->put("/equipos/{$team->id}", [
            'name' => 'Equipo Fiscal',
            'lead_id' => $lead->id,
            'area_id' => $area->id,
            'color' => '#059669',
            'member_ids' => [$memberB->id],
        ])
        ->assertRedirect('/equipos');

    expect($memberA->fresh()->team_id)->toBeNull();
    expect($memberB->fresh()->team_id)->toBe($team->id);

    // Delete team: clears team_id on members
    $this->actingAs($hr)
        ->delete("/equipos/{$team->id}")
        ->assertRedirect('/equipos');

    expect(Team::query()->where('id', $team->id)->exists())->toBeFalse();
    expect($lead->fresh()->team_id)->toBeNull();
    expect($memberB->fresh()->team_id)->toBeNull();
});

test('non-admin roles cannot mutate teams', function () {
    $team = Team::query()->create(['name' => 'Equipo Base', 'slug' => 'equipo-base']);

    foreach ([
        User::factory()->collaborator()->create(),
        User::factory()->teamLead()->create(),
        User::factory()->reception()->create(),
    ] as $user) {
        $this->actingAs($user)->post('/equipos', ['name' => 'Otro'])->assertForbidden();
        $this->actingAs($user)->put("/equipos/{$team->id}", ['name' => 'Editado'])->assertForbidden();
        $this->actingAs($user)->delete("/equipos/{$team->id}")->assertForbidden();
    }
});
