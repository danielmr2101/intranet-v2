<?php

use App\Domains\Core\Models\Area;
use App\Domains\Core\Models\Holiday;
use App\Domains\Core\Models\Position;
use App\Domains\Core\Models\Room;
use App\Domains\Core\Models\Vehicle;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing catalogs', function () {
    $this->get('/catalogos')->assertRedirect('/login');
});

test('authenticated users can view catalogs page with permission flag', function () {
    $collaborator = User::factory()->collaborator()->create();

    $this->actingAs($collaborator)
        ->get('/catalogos')
        ->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Core/Catalogs/Index')
            ->where('canManage', false)
            ->has('catalogs.areas')
            ->has('catalogs.positions')
            ->has('catalogs.rooms')
            ->has('catalogs.vehicles')
            ->has('catalogs.holidays')
        );
});

test('hr admin and super admin can create, update and delete catalog items', function () {
    $hr = User::factory()->hrAdmin()->create();

    // Area
    $this->actingAs($hr)
        ->post('/catalogos/areas', ['name' => 'Propiedad Intelectual', 'description' => 'Marcas y patentes'])
        ->assertRedirect('/catalogos?tab=areas');

    $area = Area::query()->where('name', 'Propiedad Intelectual')->firstOrFail();

    // Position linked to Area
    $this->actingAs($hr)
        ->post('/catalogos/positions', ['name' => 'Especialista IP', 'area_id' => $area->id])
        ->assertRedirect('/catalogos?tab=positions');

    $position = Position::query()->where('name', 'Especialista IP')->firstOrFail();
    expect($position->area_id)->toBe($area->id);

    // Room
    $this->actingAs($hr)
        ->post('/catalogos/rooms', ['name' => 'Sala Norte', 'location' => 'Piso 3', 'capacity' => 8])
        ->assertRedirect('/catalogos?tab=rooms');

    $room = Room::query()->where('name', 'Sala Norte')->firstOrFail();
    $this->actingAs($hr)
        ->put("/catalogos/rooms/{$room->id}", ['name' => 'Sala Norte Renovada', 'location' => 'Piso 3', 'capacity' => 10])
        ->assertRedirect('/catalogos?tab=rooms');
    expect($room->fresh()->capacity)->toBe(10);

    // Vehicle
    $this->actingAs($hr)
        ->post('/catalogos/vehicles', ['name' => 'Auto Mensajería', 'plate' => 'MSG-999', 'brand' => 'Nissan', 'model' => 'Versa', 'year' => 2024])
        ->assertRedirect('/catalogos?tab=vehicles');

    $vehicle = Vehicle::query()->where('plate', 'MSG-999')->firstOrFail();

    // Holiday
    $this->actingAs($hr)
        ->post('/catalogos/holidays', ['name' => 'Día de Prueba', 'date' => '2026-10-12', 'is_mandatory' => false])
        ->assertRedirect('/catalogos?tab=holidays');

    $holiday = Holiday::query()->where('date', '2026-10-12')->firstOrFail();

    // Delete
    $this->actingAs($hr)->delete("/catalogos/holidays/{$holiday->id}")->assertRedirect('/catalogos?tab=holidays');
    $this->actingAs($hr)->delete("/catalogos/vehicles/{$vehicle->id}")->assertRedirect('/catalogos?tab=vehicles');
    $this->actingAs($hr)->delete("/catalogos/rooms/{$room->id}")->assertRedirect('/catalogos?tab=rooms');
    $this->actingAs($hr)->delete("/catalogos/positions/{$position->id}")->assertRedirect('/catalogos?tab=positions');
    $this->actingAs($hr)->delete("/catalogos/areas/{$area->id}")->assertRedirect('/catalogos?tab=areas');

    expect(Area::query()->where('id', $area->id)->exists())->toBeFalse();
});

test('non-admin roles cannot mutate catalogs', function () {
    $area = Area::query()->create(['name' => 'Corporativo']);

    foreach ([
        User::factory()->collaborator()->create(),
        User::factory()->teamLead()->create(),
        User::factory()->reception()->create(),
    ] as $user) {
        $this->actingAs($user)
            ->post('/catalogos/areas', ['name' => 'No Permitido'])
            ->assertForbidden();

        $this->actingAs($user)
            ->put("/catalogos/areas/{$area->id}", ['name' => 'Editado'])
            ->assertForbidden();

        $this->actingAs($user)
            ->delete("/catalogos/areas/{$area->id}")
            ->assertForbidden();
    }
});

test('catalog validation rejects duplicate unique fields', function () {
    $admin = User::factory()->superAdmin()->create();
    Vehicle::query()->create(['name' => 'Auto 1', 'plate' => 'DUP-111']);

    $this->actingAs($admin)
        ->from('/catalogos?tab=vehicles')
        ->post('/catalogos/vehicles', ['name' => 'Auto 2', 'plate' => 'DUP-111'])
        ->assertSessionHasErrors('plate');
});
