<?php

use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Agenda\Models\Appointment;
use App\Domains\Core\Models\Team;
use App\Domains\Recepcion\Enums\CallStatus;
use App\Domains\Recepcion\Models\IncomingCall;
use App\Domains\Recepcion\Models\ReceptionNote;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing reception', function () {
    $this->get('/recepcion')->assertRedirect('/login');
});

test('roulette skips lawyer in an active appointment and assigns available lawyer with notification', function () {
    $reception = User::factory()->reception()->create();
    $busyLawyer = User::factory()->collaborator()->create(['name' => 'Abogado Ocupado']);
    $freeLawyer = User::factory()->collaborator()->create(['name' => 'Abogado Libre']);

    Appointment::query()->create([
        'title' => 'Junta en curso',
        'client_name' => 'Cliente Actual',
        'lawyer_id' => $busyLawyer->id,
        'starts_at' => now()->subMinutes(15),
        'ends_at' => now()->addMinutes(45),
        'status' => AppointmentStatus::InRoom,
    ]);

    $this->actingAs($reception)
        ->post('/recepcion/llamadas', [
            'caller_name' => 'Carlos Méndez',
            'subject' => 'Consulta mercantil',
            'use_roulette' => true,
        ])
        ->assertRedirect();

    $call = IncomingCall::query()->where('caller_name', 'Carlos Méndez')->firstOrFail();

    expect($call->assigned_to)->toBe($freeLawyer->id);
    expect($call->assigned_via_roulette)->toBeTrue();
    expect($freeLawyer->notifications()->count())->toBe(1);
    expect($busyLawyer->notifications()->count())->toBe(0);
});

test('roulette rotates fairly by load and round robin within a team', function () {
    $reception = User::factory()->reception()->create();
    $team = Team::query()->create(['name' => 'Equipo Corp', 'slug' => 'equipo-corp']);
    $otherTeam = Team::query()->create(['name' => 'Equipo Otro', 'slug' => 'equipo-otro']);

    $lawyerA = User::factory()->collaborator()->create(['team_id' => $team->id]);
    $lawyerB = User::factory()->collaborator()->create(['team_id' => $team->id]);
    $lawyerOther = User::factory()->collaborator()->create(['team_id' => $otherTeam->id]);

    // First call -> lawyerA (lowest id, 0 load)
    $this->actingAs($reception)->post('/recepcion/llamadas', [
        'caller_name' => 'Llamada 1',
        'subject' => 'Asunto 1',
        'team_id' => $team->id,
        'use_roulette' => true,
    ]);

    $call1 = IncomingCall::query()->where('caller_name', 'Llamada 1')->firstOrFail();
    expect($call1->assigned_to)->toBe($lawyerA->id);

    // Second call -> lawyerB (0 load vs 1 load for A)
    $this->actingAs($reception)->post('/recepcion/llamadas', [
        'caller_name' => 'Llamada 2',
        'subject' => 'Asunto 2',
        'team_id' => $team->id,
        'use_roulette' => true,
    ]);

    $call2 = IncomingCall::query()->where('caller_name', 'Llamada 2')->firstOrFail();
    expect($call2->assigned_to)->toBe($lawyerB->id);
    expect($lawyerOther->notifications()->count())->toBe(0);
});

test('collaborator cannot register calls or notes but can update assigned call status', function () {
    $collaborator = User::factory()->collaborator()->create();

    $this->actingAs($collaborator)
        ->post('/recepcion/llamadas', [
            'caller_name' => 'Test',
            'subject' => 'Test',
        ])
        ->assertForbidden();

    $call = IncomingCall::query()->create([
        'caller_name' => 'Cliente',
        'subject' => 'Seguimiento',
        'assigned_to' => $collaborator->id,
        'status' => CallStatus::Pending,
    ]);

    $this->actingAs($collaborator)
        ->post("/recepcion/llamadas/{$call->id}/estado", ['status' => 'resolved'])
        ->assertRedirect();

    expect($call->fresh()->status)->toBe(CallStatus::Resolved);
});

test('reception can create, pin and delete notes', function () {
    $reception = User::factory()->reception()->create();

    $this->actingAs($reception)
        ->post('/recepcion/notas', [
            'title' => 'Paquetería',
            'content' => 'Llegó sobre de juzgados para Litigio.',
            'is_pinned' => false,
        ])
        ->assertRedirect();

    $note = ReceptionNote::query()->where('title', 'Paquetería')->firstOrFail();
    expect($note->is_pinned)->toBeFalse();

    $this->actingAs($reception)->post("/recepcion/notas/{$note->id}/fijar")->assertRedirect();
    expect($note->fresh()->is_pinned)->toBeTrue();

    $this->actingAs($reception)->delete("/recepcion/notas/{$note->id}")->assertRedirect();
    expect(ReceptionNote::query()->whereKey($note->id)->exists())->toBeFalse();
});
