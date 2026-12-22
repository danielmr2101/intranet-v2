<?php

use App\Domains\Core\Models\Holiday;
use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Domains\Recepcion\Services\RouletteService;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing leaves', function () {
    $this->get('/vacaciones')->assertRedirect('/login');
});

test('leave calculation excludes weekends and holidays and validates balance and overlaps', function () {
    // 2027-01-04 is Monday .. 2027-01-08 is Friday (5 weekdays), minus 1 holiday = 4 business days
    Holiday::query()->create(['name' => 'Festivo Prueba', 'date' => '2027-01-06', 'is_mandatory' => true]);

    $leader = User::factory()->teamLead()->create();
    $user = User::factory()->collaborator()->create([
        'manager_id' => $leader->id,
        'vacation_days_balance' => 5,
    ]);

    $this->actingAs($user)
        ->post('/vacaciones', [
            'type' => 'vacation',
            'start_date' => '2027-01-04',
            'end_date' => '2027-01-10', // Mon-Sun (includes Sat/Sun + Jan 6 holiday => 4 business days)
            'reason' => 'Descanso',
        ])
        ->assertRedirect();

    $leave = LeaveRequest::query()->where('user_id', $user->id)->firstOrFail();
    expect($leave->days_count)->toBe(4);
    expect($leave->status)->toBe(LeaveStatus::PendingLeader);

    // Overlapping request rejected
    $this->actingAs($user)
        ->from('/vacaciones')
        ->post('/vacaciones', [
            'type' => 'vacation',
            'start_date' => '2027-01-07',
            'end_date' => '2027-01-08',
        ])
        ->assertSessionHasErrors('start_date');

    // Exceeding remaining available balance (5 - 4 reserved = 1 left; requesting 2 fails)
    $this->actingAs($user)
        ->from('/vacaciones')
        ->post('/vacaciones', [
            'type' => 'vacation',
            'start_date' => '2027-02-01', // Monday
            'end_date' => '2027-02-02', // Tuesday (2 days)
        ])
        ->assertSessionHasErrors('start_date');
});

test('hierarchical two-step approval enforces leader then hr and decrements balance', function () {
    $hr = User::factory()->hrAdmin()->create();
    $leader = User::factory()->teamLead()->create();
    $otherCollab = User::factory()->collaborator()->create();
    $requester = User::factory()->collaborator()->create([
        'manager_id' => $leader->id,
        'vacation_days_balance' => 10,
    ]);

    $this->actingAs($requester)->post('/vacaciones', [
        'type' => 'vacation',
        'start_date' => '2027-03-01', // Monday
        'end_date' => '2027-03-03', // Wednesday (3 days)
    ]);

    $leave = LeaveRequest::query()->where('user_id', $requester->id)->firstOrFail();

    // Unrelated collaborator cannot approve
    $this->actingAs($otherCollab)->post("/vacaciones/{$leave->id}/aprobar")->assertForbidden();

    // Leader approves stage 1 -> PendingHr
    $this->actingAs($leader)->post("/vacaciones/{$leave->id}/aprobar")->assertRedirect();
    expect($leave->fresh()->status)->toBe(LeaveStatus::PendingHr);

    // Leader cannot perform stage 2 (HR approval)
    $this->actingAs($leader)->post("/vacaciones/{$leave->id}/aprobar")->assertForbidden();

    // HR approves stage 2 -> Approved and balance decremented
    $this->actingAs($hr)->post("/vacaciones/{$leave->id}/aprobar")->assertRedirect();

    expect($leave->fresh()->status)->toBe(LeaveStatus::Approved);
    expect($requester->fresh()->vacation_days_balance)->toBe(7);
});

test('approved leave appears in agenda notice and marks lawyer unavailable in roulette', function () {
    $hr = User::factory()->hrAdmin()->create();
    $absentLawyer = User::factory()->collaborator()->create(['name' => 'Abogado Ausente']);
    $presentLawyer = User::factory()->collaborator()->create(['name' => 'Abogado Presente']);

    LeaveRequest::query()->create([
        'user_id' => $absentLawyer->id,
        'type' => 'vacation',
        'start_date' => today()->toDateString(),
        'end_date' => today()->addDays(2)->toDateString(),
        'days_count' => 2,
        'status' => LeaveStatus::Approved,
    ]);

    $this->actingAs($hr)
        ->get('/agenda')
        ->assertInertia(fn (Assert $page) => $page
            ->has('approvedLeaves', 1)
            ->where('approvedLeaves.0.user_name', 'Abogado Ausente')
        );

    $candidates = app(RouletteService::class)->candidates();
    $absentEntry = $candidates->firstWhere('user.id', $absentLawyer->id);
    $presentEntry = $candidates->firstWhere('user.id', $presentLawyer->id);

    expect($absentEntry['available'])->toBeFalse();
    expect($presentEntry['available'])->toBeTrue();
});
