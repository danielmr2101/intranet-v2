<?php

use App\Domains\Core\Models\Team;
use App\Domains\Documentos\Models\Document;
use App\Domains\Documentos\Models\DocumentFolder;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing documents', function () {
    $this->get('/documentos')->assertRedirect('/login');
});

test('team permissions isolate folders, previews, downloads and version uploads', function () {
    Storage::fake('local');

    $teamA = Team::query()->create(['name' => 'Equipo A', 'slug' => 'equipo-a']);
    $teamB = Team::query()->create(['name' => 'Equipo B', 'slug' => 'equipo-b']);

    $userA = User::factory()->collaborator()->create(['team_id' => $teamA->id]);
    $userB = User::factory()->collaborator()->create(['team_id' => $teamB->id]);

    $this->actingAs($userA)
        ->post('/documentos/carpetas', ['name' => 'Contratos A', 'team_id' => $teamA->id])
        ->assertRedirect();

    $folderA = DocumentFolder::query()->where('name', 'Contratos A')->firstOrFail();

    $this->actingAs($userA)
        ->post('/documentos', [
            'title' => 'Contrato Confidencial A',
            'folder_id' => $folderA->id,
            'file' => UploadedFile::fake()->create('contrato.pdf', 120, 'application/pdf'),
        ])
        ->assertRedirect();

    $doc = Document::query()->where('title', 'Contrato Confidencial A')->firstOrFail();
    $v1 = $doc->versions()->firstOrFail();

    // User A can view folder, preview, and download
    $this->actingAs($userA)->get("/documentos?folder={$folderA->id}")->assertOk();
    $this->actingAs($userA)->get("/documentos/versiones/{$v1->id}/vista-previa")->assertOk();
    $this->actingAs($userA)->get("/documentos/versiones/{$v1->id}/descargar")->assertOk();

    // User B (other team) is forbidden
    $this->actingAs($userB)->get("/documentos?folder={$folderA->id}")->assertForbidden();
    $this->actingAs($userB)->get("/documentos/versiones/{$v1->id}/vista-previa")->assertForbidden();
    $this->actingAs($userB)->get("/documentos/versiones/{$v1->id}/descargar")->assertForbidden();
    $this->actingAs($userB)->post("/documentos/{$doc->id}/versiones", [
        'file' => UploadedFile::fake()->create('hack.pdf', 50, 'application/pdf'),
    ])->assertForbidden();
});

test('uploading new version increments version number and search filters accessible docs', function () {
    Storage::fake('local');

    $teamA = Team::query()->create(['name' => 'Equipo A', 'slug' => 'equipo-a']);
    $teamB = Team::query()->create(['name' => 'Equipo B', 'slug' => 'equipo-b']);
    $userA = User::factory()->collaborator()->create(['team_id' => $teamA->id]);
    $userB = User::factory()->collaborator()->create(['team_id' => $teamB->id]);

    $this->actingAs($userA)->post('/documentos', [
        'title' => 'Manual Operativo',
        'team_id' => $teamA->id,
        'file' => UploadedFile::fake()->create('manual_v1.pdf', 100, 'application/pdf'),
    ]);

    $doc = Document::query()->where('title', 'Manual Operativo')->firstOrFail();

    $this->actingAs($userA)->post("/documentos/{$doc->id}/versiones", [
        'file' => UploadedFile::fake()->create('manual_v2.pdf', 110, 'application/pdf'),
        'change_notes' => 'Revisión 2027',
    ])->assertRedirect();

    expect($doc->fresh()->current_version)->toBe(2);
    expect($doc->versions()->count())->toBe(2);

    // Search finds for userA, hides for userB
    $this->actingAs($userA)
        ->get('/documentos?q=Manual')
        ->assertInertia(fn (Assert $page) => $page->has('documents', 1));

    $this->actingAs($userB)
        ->get('/documentos?q=Manual')
        ->assertInertia(fn (Assert $page) => $page->has('documents', 0));
});

test('only creator or hr can delete document and its stored files', function () {
    Storage::fake('local');

    $creator = User::factory()->collaborator()->create();
    $other = User::factory()->collaborator()->create();

    $this->actingAs($creator)->post('/documentos', [
        'title' => 'Política General',
        'file' => UploadedFile::fake()->create('politica.pdf', 80, 'application/pdf'),
    ]);

    $doc = Document::query()->where('title', 'Política General')->firstOrFail();
    $path = $doc->versions()->firstOrFail()->file_path;

    $this->actingAs($other)->delete("/documentos/{$doc->id}")->assertForbidden();

    $this->actingAs($creator)->delete("/documentos/{$doc->id}")->assertRedirect();

    expect(Document::query()->whereKey($doc->id)->exists())->toBeFalse();
    Storage::disk('local')->assertMissing($path);
});
