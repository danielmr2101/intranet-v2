<?php

use App\Domains\Core\Models\Vehicle;
use App\Domains\OperacionesRRHH\Enums\VehicleReservationStatus;
use App\Domains\OperacionesRRHH\Models\VehicleReservation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing fleet', function () {
    $this->get('/flotilla')->assertRedirect('/login');
});

test('overlapping vehicle reservations are rejected while back-to-back and inactive vehicles are handled', function () {
    $driverA = User::factory()->collaborator()->create();
    $driverB = User::factory()->collaborator()->create();
    $car = Vehicle::query()->create(['name' => 'Sedán 1', 'plate' => 'ABC-123', 'is_active' => true]);
    $inactiveCar = Vehicle::query()->create(['name' => 'Taller', 'plate' => 'OFF-999', 'is_active' => false]);

    $this->actingAs($driverA)
        ->post('/flotilla', [
            'vehicle_id' => $car->id,
            'purpose' => 'Juzgados',
            'starts_at' => '2027-05-10 09:00:00',
            'ends_at' => '2027-05-10 12:00:00',
        ])
        ->assertRedirect();

    // Overlapping reservation rejected
    $this->actingAs($driverB)
        ->from('/flotilla')
        ->post('/flotilla', [
            'vehicle_id' => $car->id,
            'purpose' => 'Notaría',
            'starts_at' => '2027-05-10 11:00:00',
            'ends_at' => '2027-05-10 13:00:00',
        ])
        ->assertSessionHasErrors('vehicle_id');

    // Back-to-back allowed
    $this->actingAs($driverB)
        ->post('/flotilla', [
            'vehicle_id' => $car->id,
            'purpose' => 'Audiencia',
            'starts_at' => '2027-05-10 12:00:00',
            'ends_at' => '2027-05-10 14:00:00',
        ])
        ->assertSessionHasNoErrors();

    // Inactive vehicle rejected
    $this->actingAs($driverA)
        ->from('/flotilla')
        ->post('/flotilla', [
            'vehicle_id' => $inactiveCar->id,
            'purpose' => 'No disponible',
            'starts_at' => '2027-05-11 09:00:00',
            'ends_at' => '2027-05-11 10:00:00',
        ])
        ->assertSessionHasErrors('vehicle_id');
});

test('check-out and check-in record km and fuel and reject km_in lower than km_out', function () {
    $driver = User::factory()->collaborator()->create();
    $other = User::factory()->collaborator()->create();
    $car = Vehicle::query()->create(['name' => 'SUV', 'plate' => 'SUV-001', 'is_active' => true]);

    $this->actingAs($driver)->post('/flotilla', [
        'vehicle_id' => $car->id,
        'purpose' => 'Visita cliente',
        'starts_at' => '2027-05-12 10:00:00',
        'ends_at' => '2027-05-12 13:00:00',
    ]);

    $reservation = VehicleReservation::query()->firstOrFail();

    // Unrelated user cannot check-out
    $this->actingAs($other)
        ->post("/flotilla/{$reservation->id}/check-out", ['km_out' => 15000, 'fuel_out' => 80])
        ->assertForbidden();

    // Driver checks out
    $this->actingAs($driver)
        ->post("/flotilla/{$reservation->id}/check-out", ['km_out' => 15000, 'fuel_out' => 80])
        ->assertRedirect();

    expect($reservation->fresh()->status)->toBe(VehicleReservationStatus::CheckedOut);

    // km_in < km_out rejected
    $this->actingAs($driver)
        ->from('/flotilla')
        ->post("/flotilla/{$reservation->id}/check-in", ['km_in' => 14900, 'fuel_in' => 70])
        ->assertSessionHasErrors('km_in');

    // Valid check-in
    $this->actingAs($driver)
        ->post("/flotilla/{$reservation->id}/check-in", [
            'km_in' => 15045,
            'fuel_in' => 65,
            'notes' => 'Sin incidentes',
        ])
        ->assertRedirect();

    $reservation->refresh();
    expect($reservation->status)->toBe(VehicleReservationStatus::Completed);
    expect($reservation->km_in)->toBe(15045);
    expect($reservation->fuel_in)->toBe(65);
});

test('cancelling a reservation frees the vehicle slot', function () {
    $driver = User::factory()->collaborator()->create();
    $other = User::factory()->collaborator()->create();
    $car = Vehicle::query()->create(['name' => 'Sedán 2', 'plate' => 'XYZ-999', 'is_active' => true]);

    $this->actingAs($driver)->post('/flotilla', [
        'vehicle_id' => $car->id,
        'purpose' => 'Diligencia',
        'starts_at' => '2027-05-15 09:00:00',
        'ends_at' => '2027-05-15 11:00:00',
    ]);

    $reservation = VehicleReservation::query()->firstOrFail();

    $this->actingAs($driver)->post("/flotilla/{$reservation->id}/cancelar")->assertRedirect();
    expect($reservation->fresh()->status)->toBe(VehicleReservationStatus::Cancelled);

    $this->actingAs($other)->post('/flotilla', [
        'vehicle_id' => $car->id,
        'purpose' => 'Reagendado',
        'starts_at' => '2027-05-15 09:00:00',
        'ends_at' => '2027-05-15 11:00:00',
    ])->assertSessionHasNoErrors();
});
