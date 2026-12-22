<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login when visiting home', function () {
    $this->get('/')->assertRedirect('/login');
});

test('authenticated users see the Home inertia page with shared auth user', function () {
    $user = User::factory()->superAdmin()->create();

    $response = $this->actingAs($user)->get('/');

    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('Home')
        ->has('appName')
        ->has('modules', 9)
        ->where('auth.user.id', $user->id)
        ->where('auth.user.role', 'super_admin')
        ->where('auth.user.role_label', 'Super Admin / Dirección')
    );
});

test('pwa manifest and service worker files exist in public directory', function () {
    expect(file_exists(public_path('manifest.webmanifest')))->toBeTrue();
    expect(file_exists(public_path('sw.js')))->toBeTrue();
    expect(file_exists(public_path('icons/icon.svg')))->toBeTrue();
});
