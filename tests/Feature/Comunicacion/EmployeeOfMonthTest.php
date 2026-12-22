<?php

use App\Domains\Comunicacion\Models\EmployeeMonthVote;
use App\Domains\Comunicacion\Models\EmployeeMonthWinner;
use App\Domains\Core\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing employee of the month', function () {
    $this->get('/empleado-del-mes')->assertRedirect('/login');
});

test('user cannot vote for self, same team member, or same candidate twice', function () {
    $teamA = Team::query()->create(['name' => 'Equipo A', 'slug' => 'equipo-a']);
    $teamB = Team::query()->create(['name' => 'Equipo B', 'slug' => 'equipo-b']);

    $voter = User::factory()->collaborator()->create(['team_id' => $teamA->id]);
    $teammate = User::factory()->collaborator()->create(['team_id' => $teamA->id]);
    $otherTeamUser = User::factory()->collaborator()->create(['team_id' => $teamB->id]);

    // Self vote
    $this->actingAs($voter)
        ->from('/empleado-del-mes')
        ->post('/empleado-del-mes/votar', ['candidate_id' => $voter->id])
        ->assertSessionHasErrors('candidate_id');

    // Same team vote
    $this->actingAs($voter)
        ->from('/empleado-del-mes')
        ->post('/empleado-del-mes/votar', ['candidate_id' => $teammate->id])
        ->assertSessionHasErrors('candidate_id');

    // Valid vote
    $this->actingAs($voter)
        ->post('/empleado-del-mes/votar', ['candidate_id' => $otherTeamUser->id, 'reason' => 'Gran apoyo'])
        ->assertRedirect();

    // Duplicate candidate vote in same month
    $this->actingAs($voter)
        ->from('/empleado-del-mes')
        ->post('/empleado-del-mes/votar', ['candidate_id' => $otherTeamUser->id])
        ->assertSessionHasErrors('candidate_id');

    expect(EmployeeMonthVote::query()->count())->toBe(1);
});

test('user can cast at most 3 votes per month', function () {
    $teamA = Team::query()->create(['name' => 'Equipo A', 'slug' => 'equipo-a']);
    $teamB = Team::query()->create(['name' => 'Equipo B', 'slug' => 'equipo-b']);

    $voter = User::factory()->collaborator()->create(['team_id' => $teamA->id]);
    $c1 = User::factory()->collaborator()->create(['team_id' => $teamB->id]);
    $c2 = User::factory()->collaborator()->create(['team_id' => $teamB->id]);
    $c3 = User::factory()->collaborator()->create(['team_id' => $teamB->id]);
    $c4 = User::factory()->collaborator()->create(['team_id' => $teamB->id]);

    foreach ([$c1, $c2, $c3] as $candidate) {
        $this->actingAs($voter)
            ->post('/empleado-del-mes/votar', ['candidate_id' => $candidate->id])
            ->assertSessionHasNoErrors();
    }

    // 4th vote rejected
    $this->actingAs($voter)
        ->from('/empleado-del-mes')
        ->post('/empleado-del-mes/votar', ['candidate_id' => $c4->id])
        ->assertSessionHasErrors('candidate_id');

    $this->actingAs($voter)
        ->get('/empleado-del-mes')
        ->assertInertia(fn (Assert $page) => $page
            ->where('usedVotes', 3)
            ->where('remainingVotes', 0)
        );
});

test('hr admin can publish monthly winner which closes voting and notifies winner', function () {
    $hr = User::factory()->hrAdmin()->create();
    $voter = User::factory()->collaborator()->create();
    $winner = User::factory()->collaborator()->create(['name' => 'Ganador Ejemplar']);
    $lateCandidate = User::factory()->collaborator()->create();

    $this->actingAs($voter)->post('/empleado-del-mes/votar', ['candidate_id' => $winner->id]);

    // Non-HR cannot publish
    $this->actingAs($voter)->post('/empleado-del-mes/publicar')->assertForbidden();

    // HR publishes
    $this->actingAs($hr)->post('/empleado-del-mes/publicar')->assertRedirect();

    $record = EmployeeMonthWinner::query()->where('period', now()->format('Y-m'))->firstOrFail();
    expect($record->winner_id)->toBe($winner->id);
    expect($record->votes_count)->toBe(1);
    expect($winner->notifications()->count())->toBe(1);

    // Voting is now closed for this month
    $this->actingAs($voter)
        ->from('/empleado-del-mes')
        ->post('/empleado-del-mes/votar', ['candidate_id' => $lateCandidate->id])
        ->assertSessionHasErrors('candidate_id');
});
