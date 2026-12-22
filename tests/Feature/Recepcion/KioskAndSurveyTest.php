<?php

use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Agenda\Models\Appointment;
use App\Domains\Core\Models\Room;
use App\Domains\Recepcion\Events\AppointmentCalledInKiosk;
use App\Domains\Recepcion\Models\AppointmentSurvey;
use App\Domains\Recepcion\Models\KioskAd;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('public kiosk screen renders waiting appointments and active ads without login', function () {
    $room = Room::query()->create(['name' => 'Sala 1', 'capacity' => 6]);

    Appointment::query()->create([
        'title' => 'Cita en sala',
        'client_name' => 'Cliente Llamado',
        'room_id' => $room->id,
        'starts_at' => today()->setTime(10, 0),
        'ends_at' => today()->setTime(11, 0),
        'status' => AppointmentStatus::InRoom,
    ]);

    KioskAd::query()->create([
        'title' => 'Bienvenidos al Despacho',
        'body' => 'Horario de atención 9:00 a 18:00.',
        'is_active' => true,
    ]);

    KioskAd::query()->create([
        'title' => 'Anuncio Pausado',
        'is_active' => false,
    ]);

    $this->get('/pantalla-sala')
        ->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Public/KioskScreen')
            ->has('waitingAppointments', 1)
            ->where('calledAppointment.client_name', 'Cliente Llamado')
            ->has('ads', 1)
            ->where('ads.0.title', 'Bienvenidos al Despacho')
        );
});

test('moving appointment to in_room dispatches AppointmentCalledInKiosk event', function () {
    Event::fake([AppointmentCalledInKiosk::class]);

    $reception = User::factory()->reception()->create();
    $appointment = Appointment::query()->create([
        'title' => 'Junta',
        'client_name' => 'Visitante',
        'starts_at' => today()->setTime(11, 0),
        'ends_at' => today()->setTime(12, 0),
        'status' => AppointmentStatus::InReception,
    ]);

    $this->actingAs($reception)
        ->post("/agenda/{$appointment->id}/estado", ['status' => 'in_room'])
        ->assertRedirect();

    Event::assertDispatched(AppointmentCalledInKiosk::class, fn ($e) => $e->appointment->id === $appointment->id);
});

test('reception can manage kiosk ads while collaborator is forbidden', function () {
    $reception = User::factory()->reception()->create();
    $collaborator = User::factory()->collaborator()->create();

    $this->actingAs($collaborator)
        ->post('/kiosco/publicidad', ['title' => 'No permitido'])
        ->assertForbidden();

    $this->actingAs($reception)
        ->post('/kiosco/publicidad', ['title' => 'Aviso Nuevo', 'body' => 'Contenido'])
        ->assertRedirect();

    $ad = KioskAd::query()->where('title', 'Aviso Nuevo')->firstOrFail();
    expect($ad->is_active)->toBeTrue();

    $this->actingAs($reception)->post("/kiosco/publicidad/{$ad->id}/estado")->assertRedirect();
    expect($ad->fresh()->is_active)->toBeFalse();

    $this->actingAs($reception)->delete("/kiosco/publicidad/{$ad->id}")->assertRedirect();
    expect(KioskAd::query()->whereKey($ad->id)->exists())->toBeFalse();
});

test('public qr survey works without login and prevents duplicate submission', function () {
    $appointment = Appointment::query()->create([
        'title' => 'Asesoría',
        'client_name' => 'Cliente QR',
        'starts_at' => today()->setTime(15, 0),
        'ends_at' => today()->setTime(16, 0),
        'status' => AppointmentStatus::Completed,
        'qr_token' => 'token-unico-123',
    ]);

    $this->get('/encuesta/token-invalido')->assertNotFound();

    $this->get('/encuesta/token-unico-123')
        ->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Public/Survey')
            ->where('alreadySubmitted', false)
        );

    $this->post('/encuesta/token-unico-123', [
        'overall_rating' => 5,
        'attention_rating' => 5,
        'wait_time_rating' => 4,
        'comments' => 'Excelente atención.',
    ])->assertRedirect('/encuesta/token-unico-123');

    // Second submission does not create duplicate row
    $this->post('/encuesta/token-unico-123', [
        'overall_rating' => 1,
        'attention_rating' => 1,
        'wait_time_rating' => 1,
    ])->assertRedirect('/encuesta/token-unico-123');

    expect(AppointmentSurvey::query()->where('appointment_id', $appointment->id)->count())->toBe(1);
    expect(AppointmentSurvey::query()->where('appointment_id', $appointment->id)->firstOrFail()->overall_rating)->toBe(5);

    $this->get('/encuesta/token-unico-123')
        ->assertInertia(fn (Assert $page) => $page->where('alreadySubmitted', true));
});
