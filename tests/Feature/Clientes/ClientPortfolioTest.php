<?php

use App\Domains\Agenda\Models\Appointment;
use App\Domains\Clientes\Models\Client;
use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Models\Team;
use App\Domains\Recepcion\Models\IncomingCall;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('redirects guests when accessing clientes', function () {
    $this->get('/clientes')->assertRedirect('/login');
});

it('allows reception and team members to create, congratulate and isolate clients by team', function () {
    $reception = User::factory()->create(['role' => UserRole::Reception]);
    $teamA = Team::query()->create([
        'name' => 'Equipo A',
        'slug' => 'equipo-a',
        'color' => '#0f2744',
        'is_active' => true,
    ]);
    $teamB = Team::query()->create([
        'name' => 'Equipo B',
        'slug' => 'equipo-b',
        'color' => '#16365d',
        'is_active' => true,
    ]);

    $memberA = User::factory()->create(['role' => UserRole::Collaborator, 'team_id' => $teamA->id]);
    $memberB = User::factory()->create(['role' => UserRole::Collaborator, 'team_id' => $teamB->id]);

    $this->actingAs($memberA)
        ->post('/clientes', [
            'name' => 'Grupo Industrial Alfa',
            'type' => 'company',
            'tier' => 'vip',
            'email' => 'contacto@alfa.mx',
            'team_id' => $teamA->id,
            'special_date' => now()->addDays(3)->format('Y-m-d'),
            'special_date_label' => 'Aniversario',
            'preferences' => 'Recibir en Sala Ejecutiva con café americano.',
        ])
        ->assertRedirect();

    $client = Client::query()->where('name', 'Grupo Industrial Alfa')->firstOrFail();

    expect($client->tier->value)->toBe('vip');
    expect($client->daysUntilSpecialDate())->toBe(3);

    // Reception can mark as congratulated
    $this->actingAs($reception)
        ->post("/clientes/{$client->id}/felicitar")
        ->assertRedirect();

    expect($client->fresh()->last_congratulated_year)->toBe(now()->year);

    // Member from Team B cannot edit or delete Team A's client
    $this->actingAs($memberB)
        ->put("/clientes/{$client->id}", [
            'name' => 'Intento no autorizado',
            'type' => 'company',
            'tier' => 'vip',
        ])
        ->assertForbidden();
});

it('returns 360 history of appointments and calls for a client', function () {
    $reception = User::factory()->create(['role' => UserRole::Reception]);

    $client = Client::query()->create([
        'name' => 'Lic. Sofía Navarro',
        'type' => 'individual',
        'tier' => 'vip',
        'email' => 'sofia@navarro.mx',
        'preferences' => 'Café expreso sin azúcar',
        'created_by' => $reception->id,
    ]);

    Appointment::query()->create([
        'title' => 'Revisión de contrato',
        'client_name' => 'Lic. Sofía Navarro',
        'client_email' => 'sofia@navarro.mx',
        'starts_at' => now()->addHour(),
        'ends_at' => now()->addHours(2),
        'status' => 'scheduled',
        'created_by' => $reception->id,
    ]);

    IncomingCall::query()->create([
        'caller_name' => 'Lic. Sofía Navarro',
        'subject' => 'Confirmar hora de cita',
        'status' => 'pending',
        'created_by' => $reception->id,
    ]);

    $this->actingAs($reception)
        ->getJson("/clientes/{$client->id}/historial")
        ->assertOk()
        ->assertJsonCount(1, 'appointments')
        ->assertJsonCount(1, 'calls');
});
