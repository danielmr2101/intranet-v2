<?php

use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Agenda\Models\Appointment;
use App\Domains\Core\Models\Room;
use App\Domains\Core\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing agenda', function () {
    $this->get('/agenda')->assertRedirect('/login');
});

test('user can create appointment and qr token is generated', function () {
    $user = User::factory()->collaborator()->create();
    $room = Room::query()->create(['name' => 'Sala A', 'capacity' => 6]);
    $team = Team::query()->create(['name' => 'Equipo Corp', 'slug' => 'equipo-corp']);

    $this->actingAs($user)
        ->post('/agenda', [
            'title' => 'Revisión de contrato',
            'client_name' => 'ACME SA',
            'room_id' => $room->id,
            'team_id' => $team->id,
            'lawyer_id' => $user->id,
            'starts_at' => '2026-12-22 10:00:00',
            'ends_at' => '2026-12-22 11:00:00',
        ])
        ->assertRedirect();

    $appointment = Appointment::query()->where('title', 'Revisión de contrato')->firstOrFail();
    expect($appointment->status)->toBe(AppointmentStatus::Scheduled);
    expect($appointment->qr_token)->not->toBeNull();
});

test('overlapping room, lawyer, or team appointments are rejected', function () {
    $lawyerA = User::factory()->collaborator()->create();
    $lawyerB = User::factory()->collaborator()->create();
    $roomA = Room::query()->create(['name' => 'Sala A', 'capacity' => 4]);
    $roomB = Room::query()->create(['name' => 'Sala B', 'capacity' => 4]);
    $teamA = Team::query()->create(['name' => 'Equipo A', 'slug' => 'equipo-a']);
    $teamB = Team::query()->create(['name' => 'Equipo B', 'slug' => 'equipo-b']);

    $this->actingAs($lawyerA)->post('/agenda', [
        'title' => 'Cita base',
        'client_name' => 'Cliente 1',
        'room_id' => $roomA->id,
        'team_id' => $teamA->id,
        'lawyer_id' => $lawyerA->id,
        'starts_at' => '2026-12-22 10:00:00',
        'ends_at' => '2026-12-22 11:00:00',
    ])->assertRedirect();

    // Overlap by room
    $this->actingAs($lawyerB)->from('/agenda')->post('/agenda', [
        'title' => 'Choque sala',
        'client_name' => 'Cliente 2',
        'room_id' => $roomA->id,
        'team_id' => $teamB->id,
        'lawyer_id' => $lawyerB->id,
        'starts_at' => '2026-12-22 10:30:00',
        'ends_at' => '2026-12-22 11:30:00',
    ])->assertSessionHasErrors('room_id');

    // Overlap by lawyer
    $this->actingAs($lawyerA)->from('/agenda')->post('/agenda', [
        'title' => 'Choque abogado',
        'client_name' => 'Cliente 3',
        'room_id' => $roomB->id,
        'team_id' => $teamB->id,
        'lawyer_id' => $lawyerA->id,
        'starts_at' => '2026-12-22 10:15:00',
        'ends_at' => '2026-12-22 10:45:00',
    ])->assertSessionHasErrors('lawyer_id');

    // Overlap by team
    $this->actingAs($lawyerB)->from('/agenda')->post('/agenda', [
        'title' => 'Choque equipo',
        'client_name' => 'Cliente 4',
        'room_id' => $roomB->id,
        'team_id' => $teamA->id,
        'lawyer_id' => $lawyerB->id,
        'starts_at' => '2026-12-22 09:30:00',
        'ends_at' => '2026-12-22 10:30:00',
    ])->assertSessionHasErrors('team_id');

    // Back-to-back (11:00 - 12:00) is allowed
    $this->actingAs($lawyerA)->post('/agenda', [
        'title' => 'Cita consecutiva',
        'client_name' => 'Cliente 5',
        'room_id' => $roomA->id,
        'team_id' => $teamA->id,
        'lawyer_id' => $lawyerA->id,
        'starts_at' => '2026-12-22 11:00:00',
        'ends_at' => '2026-12-22 12:00:00',
    ])->assertSessionHasNoErrors();
});

test('cancelling an appointment requires a reason and frees the time slot', function () {
    $user = User::factory()->reception()->create();
    $room = Room::query()->create(['name' => 'Sala Principal', 'capacity' => 8]);

    $this->actingAs($user)->post('/agenda', [
        'title' => 'Junta cancelable',
        'client_name' => 'Cliente X',
        'room_id' => $room->id,
        'starts_at' => '2026-12-22 14:00:00',
        'ends_at' => '2026-12-22 15:00:00',
    ]);

    $appointment = Appointment::query()->where('title', 'Junta cancelable')->firstOrFail();

    // Missing reason fails
    $this->actingAs($user)
        ->from('/agenda')
        ->post("/agenda/{$appointment->id}/cancelar", ['cancellation_reason' => ''])
        ->assertSessionHasErrors('cancellation_reason');

    // Valid cancel frees slot
    $this->actingAs($user)
        ->post("/agenda/{$appointment->id}/cancelar", ['cancellation_reason' => 'El cliente reagendó'])
        ->assertRedirect();

    expect($appointment->fresh()->status)->toBe(AppointmentStatus::Cancelled);

    // Rebooking same room/time now succeeds
    $this->actingAs($user)->post('/agenda', [
        'title' => 'Nueva junta en mismo horario',
        'client_name' => 'Cliente Y',
        'room_id' => $room->id,
        'starts_at' => '2026-12-22 14:00:00',
        'ends_at' => '2026-12-22 15:00:00',
    ])->assertSessionHasNoErrors();
});

test('agenda views filter today, active, cancelled and status transitions work', function () {
    $user = User::factory()->reception()->create();

    $todayAppt = Appointment::query()->create([
        'title' => 'Cita hoy',
        'client_name' => 'Hoy SA',
        'created_by' => $user->id,
        'starts_at' => today()->setTime(10, 0),
        'ends_at' => today()->setTime(11, 0),
        'status' => AppointmentStatus::Scheduled,
    ]);

    Appointment::query()->create([
        'title' => 'Cita cancelada',
        'client_name' => 'Cancelada SA',
        'created_by' => $user->id,
        'starts_at' => today()->setTime(12, 0),
        'ends_at' => today()->setTime(13, 0),
        'status' => AppointmentStatus::Cancelled,
        'cancellation_reason' => 'Motivo de prueba',
        'cancelled_at' => now(),
    ]);

    $this->actingAs($user)
        ->get('/agenda?view=today')
        ->assertInertia(fn (Assert $page) => $page
            ->component('Agenda/Index')
            ->where('activeView', 'today')
            ->has('appointments', 1)
            ->where('appointments.0.title', 'Cita hoy')
        );

    $this->actingAs($user)
        ->get('/agenda?view=cancelled')
        ->assertInertia(fn (Assert $page) => $page
            ->where('activeView', 'cancelled')
            ->has('appointments', 1)
            ->where('appointments.0.cancellation_reason', 'Motivo de prueba')
        );

    $this->actingAs($user)
        ->post("/agenda/{$todayAppt->id}/estado", ['status' => 'in_reception'])
        ->assertRedirect();

    expect($todayAppt->fresh()->status)->toBe(AppointmentStatus::InReception);
});
