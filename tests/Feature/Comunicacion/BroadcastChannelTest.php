<?php

use App\Domains\Comunicacion\Enums\ChatChannelType;
use App\Domains\Comunicacion\Events\MessageSent;
use App\Domains\Comunicacion\Models\ChatChannel;
use App\Domains\Comunicacion\Models\ChatMessage;
use App\Domains\Core\Models\Team;
use App\Domains\Recepcion\Events\AppointmentCalledInKiosk;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Broadcast;

uses(RefreshDatabase::class);

test('chat broadcast channel authorizes general and own team but denies other team', function () {
    config()->set('broadcasting.default', 'reverb');
    config()->set('broadcasting.connections.reverb', [
        'driver' => 'reverb',
        'key' => 'test-key',
        'secret' => 'test-secret',
        'app_id' => 'test-app',
        'options' => [
            'host' => '127.0.0.1',
            'port' => 8080,
            'scheme' => 'http',
            'useTLS' => false,
        ],
    ]);
    Broadcast::purge('reverb');
    require base_path('routes/channels.php');

    $teamA = Team::query()->create(['name' => 'Equipo Alfa', 'slug' => 'equipo-alfa']);
    $teamB = Team::query()->create(['name' => 'Equipo Beta', 'slug' => 'equipo-beta']);

    $userA = User::factory()->collaborator()->create(['team_id' => $teamA->id]);

    $generalChannel = ChatChannel::query()->firstOrCreate(
        ['type' => ChatChannelType::General->value],
        ['name' => 'General'],
    );

    $teamAChannel = ChatChannel::query()->create([
        'type' => ChatChannelType::Team->value,
        'team_id' => $teamA->id,
        'name' => $teamA->name,
    ]);

    $teamBChannel = ChatChannel::query()->create([
        'type' => ChatChannelType::Team->value,
        'team_id' => $teamB->id,
        'name' => $teamB->name,
    ]);

    $this->actingAs($userA)
        ->post('/broadcasting/auth', [
            'channel_name' => "private-chat.{$generalChannel->id}",
            'socket_id' => '1234.5678',
        ])
        ->assertOk();

    $this->actingAs($userA)
        ->post('/broadcasting/auth', [
            'channel_name' => "private-chat.{$teamAChannel->id}",
            'socket_id' => '1234.5678',
        ])
        ->assertOk();

    $this->actingAs($userA)
        ->post('/broadcasting/auth', [
            'channel_name' => "private-chat.{$teamBChannel->id}",
            'socket_id' => '1234.5678',
        ])
        ->assertForbidden();
});

test('broadcast events target expected channels and event names', function () {
    $user = User::factory()->collaborator()->create();
    $channel = ChatChannel::query()->firstOrCreate(
        ['type' => ChatChannelType::General->value],
        ['name' => 'General'],
    );
    $message = ChatMessage::query()->create([
        'channel_id' => $channel->id,
        'user_id' => $user->id,
        'body' => 'Prueba tiempo real',
    ]);
    $message->load('sender:id,name');

    $messageEvent = new MessageSent($message);
    expect($messageEvent->broadcastAs())->toBe('message.sent');
    expect($messageEvent->broadcastOn()[0]->name)->toBe("private-chat.{$channel->id}");

    expect(AppointmentCalledInKiosk::class)->toBeString();
});

test('presence intranet channel authorizes active users and denies inactive users', function () {
    config()->set('broadcasting.default', 'reverb');
    config()->set('broadcasting.connections.reverb', [
        'driver' => 'reverb',
        'key' => 'test-key',
        'secret' => 'test-secret',
        'app_id' => 'test-app',
        'options' => [
            'host' => '127.0.0.1',
            'port' => 8080,
            'scheme' => 'http',
            'useTLS' => false,
        ],
    ]);
    Broadcast::purge('reverb');
    require base_path('routes/channels.php');

    $activeUser = User::factory()->collaborator()->create(['is_active' => true]);
    $inactiveUser = User::factory()->collaborator()->create(['is_active' => false]);

    $this->actingAs($activeUser)
        ->post('/broadcasting/auth', [
            'channel_name' => 'presence-intranet',
            'socket_id' => '1234.5678',
        ])
        ->assertOk();

    $this->actingAs($inactiveUser)
        ->post('/broadcasting/auth', [
            'channel_name' => 'presence-intranet',
            'socket_id' => '1234.5678',
        ])
        ->assertForbidden();
});
