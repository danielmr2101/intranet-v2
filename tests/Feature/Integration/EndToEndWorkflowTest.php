<?php

use App\Domains\Agenda\Models\Appointment;
use App\Domains\Core\Models\Room;
use App\Domains\Core\Models\Team;
use App\Domains\Core\Models\Vehicle;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Domains\OperacionesRRHH\Models\VehicleReservation;
use App\Domains\Recepcion\Services\RouletteService;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('full cross-domain workflow integrates agenda, kiosk, survey, leaves, expenses, fleet and live reports', function () {
    Storage::fake('local');

    $team = Team::query()->create(['name' => 'Equipo Integral', 'slug' => 'equipo-integral']);
    $room = Room::query()->create(['name' => 'Sala Ejecutiva', 'capacity' => 8]);
    $vehicle = Vehicle::query()->create(['name' => 'Auto Flotilla', 'plate' => 'E2E-100', 'is_active' => true]);

    $hr = User::factory()->hrAdmin()->create();
    $lead = User::factory()->teamLead()->create(['team_id' => $team->id]);
    $lawyer = User::factory()->collaborator()->create(['team_id' => $team->id, 'manager_id' => $lead->id]);
    $reception = User::factory()->reception()->create();

    // 1. Agenda -> Kiosk -> Public QR Survey
    $this->actingAs($reception)->post('/agenda', [
        'title' => 'Audiencia E2E',
        'client_name' => 'Cliente Integral',
        'room_id' => $room->id,
        'lawyer_id' => $lawyer->id,
        'starts_at' => today()->setTime(10, 0)->format('Y-m-d H:i:s'),
        'ends_at' => today()->setTime(11, 0)->format('Y-m-d H:i:s'),
    ])->assertRedirect();

    $appointment = Appointment::query()->firstOrFail();

    $this->actingAs($reception)->post("/agenda/{$appointment->id}/estado", ['status' => 'in_room']);
    $this->get('/pantalla-sala')->assertInertia(fn (Assert $p) => $p
        ->where('calledAppointment.client_name', 'Cliente Integral')
    );

    $this->actingAs($reception)->post("/agenda/{$appointment->id}/estado", ['status' => 'completed']);
    $this->post("/encuesta/{$appointment->qr_token}", [
        'overall_rating' => 5,
        'attention_rating' => 5,
        'wait_time_rating' => 5,
    ])->assertRedirect();

    // 2. Leave Request (2-step) -> reflected in Agenda & Roulette
    $this->actingAs($lawyer)->post('/vacaciones', [
        'type' => 'vacation',
        'start_date' => today()->toDateString(),
        'end_date' => today()->addDays(2)->toDateString(),
    ])->assertRedirect()->assertSessionHasNoErrors();

    $leave = LeaveRequest::query()->firstOrFail();
    $this->actingAs($lead)->post("/vacaciones/{$leave->id}/aprobar");
    $this->actingAs($hr)->post("/vacaciones/{$leave->id}/aprobar");

    $rouletteEntry = app(RouletteService::class)->candidates()->firstWhere('user.id', $lawyer->id);
    expect($rouletteEntry['available'])->toBeFalse();

    // 3. Expense Request (2-step + receipt + settle)
    $this->actingAs($lawyer)->post('/viaticos', [
        'title' => 'Traslado E2E',
        'departure_date' => today()->toDateString(),
        'return_date' => today()->toDateString(),
        'requested_amount' => 1200,
    ]);
    $expense = ExpenseRequest::query()->firstOrFail();
    $this->actingAs($lead)->post("/viaticos/{$expense->id}/aprobar");
    $this->actingAs($hr)->post("/viaticos/{$expense->id}/aprobar");
    $this->actingAs($lawyer)->post("/viaticos/{$expense->id}/comprobantes", [
        'concept' => 'Caseta',
        'amount' => 1200,
        'pdf_file' => UploadedFile::fake()->create('caseta.pdf', 50, 'application/pdf'),
    ]);
    $this->actingAs($hr)->post("/viaticos/{$expense->id}/cerrar");

    // 4. Fleet Reservation -> Check-out -> Check-in
    $this->actingAs($lawyer)->post('/flotilla', [
        'vehicle_id' => $vehicle->id,
        'purpose' => 'Juzgados E2E',
        'starts_at' => today()->addDay()->setTime(9, 0)->format('Y-m-d H:i:s'),
        'ends_at' => today()->addDay()->setTime(11, 0)->format('Y-m-d H:i:s'),
    ]);
    $reservation = VehicleReservation::query()->firstOrFail();
    $this->actingAs($lawyer)->post("/flotilla/{$reservation->id}/check-out", ['km_out' => 1000, 'fuel_out' => 90]);
    $this->actingAs($lawyer)->post("/flotilla/{$reservation->id}/check-in", ['km_in' => 1030, 'fuel_in' => 80]);

    // 5. Live Metrics in Reports reflect all modules
    $this->actingAs($hr)
        ->get('/reportes')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('metrics.kpis.appointments_total', 1)
            ->where('metrics.kpis.fleet_reservations_total', 1)
            ->where('metrics.satisfaction.surveys_count', 1)
            ->where('metrics.hr.leaves_approved', 1)
            ->where('metrics.hr.expenses_settled_count', 1)
        );
});
