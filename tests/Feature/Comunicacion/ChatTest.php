<?php

use App\Domains\Comunicacion\Enums\ChatChannelType;
use App\Domains\Comunicacion\Events\MessageSent;
use App\Domains\Comunicacion\Models\ChatChannel;
use App\Domains\Comunicacion\Models\ChatMessage;
use App\Domains\Core\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing chat', function () {
    $this->get('/chat')->assertRedirect('/login');
});

test('user sees general and own team channel but cannot access other team channel', function () {
    $teamA = Team::query()->create(['name' => 'Equipo A', 'slug' => 'equipo-a']);
    $teamB = Team::query()->create(['name' => 'Equipo B', 'slug' => 'equipo-b']);

    $userA = User::factory()->collaborator()->create(['team_id' => $teamA->id]);

    $this->actingAs($userA)
        ->get('/chat')
        ->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Comunicacion/Chat/Index')
            ->has('channels', 2)
        );

    $channelB = ChatChannel::query()
        ->where('type', ChatChannelType::Team->value)
        ->where('team_id', $teamB->id)
        ->firstOrFail();

    $this->actingAs($userA)->get("/chat?channel={$channelB->id}")->assertForbidden();
    $this->actingAs($userA)->post("/chat/{$channelB->id}/mensajes", ['body' => 'Hola'])->assertForbidden();
});

test('sending a message persists it and dispatches MessageSent event', function () {
    Event::fake([MessageSent::class]);

    $user = User::factory()->collaborator()->create();

    $this->actingAs($user)->get('/chat')->assertStatus(200);
    $general = ChatChannel::query()->where('type', ChatChannelType::General->value)->firstOrFail();

    $this->actingAs($user)
        ->post("/chat/{$general->id}/mensajes", ['body' => 'Buenos días equipo'])
        ->assertRedirect("/chat?channel={$general->id}");

    expect(ChatMessage::query()->where('channel_id', $general->id)->count())->toBe(1);
    Event::assertDispatched(MessageSent::class, fn ($e) => $e->message->body === 'Buenos días equipo');
});

test('direct message channel is private to its two participants and reused', function () {
    $userA = User::factory()->collaborator()->create();
    $userB = User::factory()->collaborator()->create();
    $intruder = User::factory()->collaborator()->create();

    $this->actingAs($userA)
        ->post('/chat/directo', ['recipient_id' => $userB->id])
        ->assertRedirect();

    $dm = ChatChannel::query()->where('type', ChatChannelType::Direct->value)->firstOrFail();

    // Reusing DM does not create a second channel
    $this->actingAs($userB)
        ->post('/chat/directo', ['recipient_id' => $userA->id])
        ->assertRedirect("/chat?channel={$dm->id}");

    expect(ChatChannel::query()->where('type', ChatChannelType::Direct->value)->count())->toBe(1);

    // Intruder cannot read or post in DM
    $this->actingAs($intruder)->get("/chat?channel={$dm->id}")->assertForbidden();
    $this->actingAs($intruder)->post("/chat/{$dm->id}/mensajes", ['body' => 'Espía'])->assertForbidden();
});

test('chat widget endpoints return json channels, direct threads and messages', function () {
    Event::fake([MessageSent::class]);

    $userA = User::factory()->collaborator()->create();
    $userB = User::factory()->collaborator()->create();

    $this->actingAs($userA)
        ->getJson('/chat/widget')
        ->assertOk()
        ->assertJsonStructure(['channels', 'activeChannel', 'messages', 'users']);

    $dmResponse = $this->actingAs($userA)
        ->postJson('/chat/directo', ['recipient_id' => $userB->id])
        ->assertOk()
        ->assertJsonPath('activeChannel.other_user_id', $userB->id);

    $channelId = $dmResponse->json('activeChannel.id');

    $this->actingAs($userA)
        ->postJson("/chat/{$channelId}/mensajes", ['body' => 'Hola desde widget'])
        ->assertCreated()
        ->assertJsonPath('message.body', 'Hola desde widget')
        ->assertJsonPath('message.is_mine', true);
});
