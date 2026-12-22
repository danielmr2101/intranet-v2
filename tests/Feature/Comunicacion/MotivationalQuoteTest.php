<?php

use App\Domains\Comunicacion\Models\MotivationalQuote;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('home displays scheduled daily quote when present for today', function () {
    $user = User::factory()->collaborator()->create();

    MotivationalQuote::query()->create([
        'quote' => 'Frase general',
        'author' => 'Autor A',
        'is_active' => true,
    ]);

    MotivationalQuote::query()->create([
        'quote' => 'Frase programada para hoy',
        'author' => 'Dirección',
        'scheduled_date' => now()->toDateString(),
        'is_active' => true,
    ]);

    $this->actingAs($user)
        ->get('/')
        ->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Home')
            ->where('dailyQuote.quote', 'Frase programada para hoy')
            ->where('dailyQuote.author', 'Dirección')
        );
});

test('hr admin can list, create, update and delete motivational quotes', function () {
    $hr = User::factory()->hrAdmin()->create();

    $this->actingAs($hr)
        ->get('/frases')
        ->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Comunicacion/Quotes/Index')
            ->where('canManage', true)
        );

    $this->actingAs($hr)
        ->post('/frases', [
            'quote' => 'La constancia supera al talento.',
            'author' => 'Anónimo',
            'is_active' => true,
        ])
        ->assertRedirect('/frases');

    $quote = MotivationalQuote::query()->where('quote', 'La constancia supera al talento.')->firstOrFail();

    $this->actingAs($hr)
        ->put("/frases/{$quote->id}", [
            'quote' => 'La constancia y la ética hacen la diferencia.',
            'author' => 'Equipo',
            'is_active' => true,
        ])
        ->assertRedirect('/frases');

    expect($quote->fresh()->author)->toBe('Equipo');

    $this->actingAs($hr)
        ->delete("/frases/{$quote->id}")
        ->assertRedirect('/frases');

    expect(MotivationalQuote::query()->whereKey($quote->id)->exists())->toBeFalse();
});

test('non-hr roles cannot mutate motivational quotes', function () {
    $quote = MotivationalQuote::query()->create([
        'quote' => 'Base',
        'is_active' => true,
    ]);

    foreach ([
        User::factory()->collaborator()->create(),
        User::factory()->teamLead()->create(),
        User::factory()->reception()->create(),
    ] as $user) {
        $this->actingAs($user)->post('/frases', ['quote' => 'No'])->assertForbidden();
        $this->actingAs($user)->put("/frases/{$quote->id}", ['quote' => 'Edit'])->assertForbidden();
        $this->actingAs($user)->delete("/frases/{$quote->id}")->assertForbidden();
    }
});
