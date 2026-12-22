<?php

use App\Domains\Core\Notifications\IntranetNotification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing notifications', function () {
    $this->get('/notificaciones')->assertRedirect('/login');
});

test('authenticated user sees unread count in shared props and notifications list', function () {
    $user = User::factory()->collaborator()->create();

    $user->notify(new IntranetNotification(
        title: 'Nueva cita asignada',
        message: 'Tienes una cita a las 11:00 AM.',
        category: 'agenda',
        actionUrl: '/directorio',
    ));

    $this->actingAs($user)
        ->get('/')
        ->assertInertia(fn (Assert $page) => $page
            ->where('notifications.unread_count', 1)
            ->has('notifications.recent', 1)
            ->where('notifications.recent.0.title', 'Nueva cita asignada')
        );

    $this->actingAs($user)
        ->get('/notificaciones')
        ->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Core/Notifications/Index')
            ->has('items', 1)
        );
});

test('user can mark single and all notifications as read', function () {
    $user = User::factory()->create();

    $user->notify(new IntranetNotification('Aviso 1', 'Mensaje 1'));
    $user->notify(new IntranetNotification('Aviso 2', 'Mensaje 2'));

    $first = $user->notifications()->latest()->firstOrFail();

    $this->actingAs($user)
        ->post("/notificaciones/{$first->id}/leer")
        ->assertRedirect();

    expect($user->unreadNotifications()->count())->toBe(1);

    $this->actingAs($user)
        ->post('/notificaciones/leer-todas')
        ->assertRedirect();

    expect($user->unreadNotifications()->count())->toBe(0);
});

test('user cannot mark another users notification as read', function () {
    $owner = User::factory()->create();
    $other = User::factory()->create();

    $owner->notify(new IntranetNotification('Privado', 'Solo para dueño'));
    $notification = $owner->notifications()->firstOrFail();

    $this->actingAs($other)
        ->post("/notificaciones/{$notification->id}/leer")
        ->assertNotFound();
});
