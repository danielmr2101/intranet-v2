<?php

use App\Domains\OperacionesRRHH\Enums\ExpenseStatus;
use App\Domains\OperacionesRRHH\Models\ExpenseReceipt;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing expenses', function () {
    $this->get('/viaticos')->assertRedirect('/login');
});

test('expense request follows hierarchical approval and allows pdf/xml receipt upload and settlement', function () {
    Storage::fake('local');

    $hr = User::factory()->hrAdmin()->create();
    $leader = User::factory()->teamLead()->create();
    $requester = User::factory()->collaborator()->create(['manager_id' => $leader->id]);
    $stranger = User::factory()->collaborator()->create();

    // Create expense
    $this->actingAs($requester)
        ->post('/viaticos', [
            'title' => 'Audiencia Monterrey',
            'destination' => 'Monterrey, NL',
            'departure_date' => '2027-04-10',
            'return_date' => '2027-04-12',
            'requested_amount' => 4500.00,
        ])
        ->assertRedirect();

    $expense = ExpenseRequest::query()->where('title', 'Audiencia Monterrey')->firstOrFail();
    expect($expense->status)->toBe(ExpenseStatus::PendingLeader);

    // Cannot upload receipt before approval
    $this->actingAs($requester)
        ->post("/viaticos/{$expense->id}/comprobantes", [
            'concept' => 'Vuelo',
            'amount' => 2000,
            'pdf_file' => UploadedFile::fake()->create('factura.pdf', 100, 'application/pdf'),
        ])
        ->assertForbidden();

    // Leader approves -> PendingHr
    $this->actingAs($leader)->post("/viaticos/{$expense->id}/aprobar")->assertRedirect();
    expect($expense->fresh()->status)->toBe(ExpenseStatus::PendingHr);

    // HR approves -> Approved
    $this->actingAs($hr)->post("/viaticos/{$expense->id}/aprobar")->assertRedirect();
    expect($expense->fresh()->status)->toBe(ExpenseStatus::Approved);

    // Requester uploads PDF + XML
    $this->actingAs($requester)
        ->post("/viaticos/{$expense->id}/comprobantes", [
            'concept' => 'Hospedaje',
            'amount' => 2200.50,
            'pdf_file' => UploadedFile::fake()->create('hotel.pdf', 150, 'application/pdf'),
            'xml_file' => UploadedFile::fake()->create('hotel.xml', 20, 'application/xml'),
        ])
        ->assertRedirect();

    expect($expense->fresh()->status)->toBe(ExpenseStatus::InVerification);

    $receipt = ExpenseReceipt::query()->where('expense_request_id', $expense->id)->firstOrFail();
    Storage::disk('local')->assertExists($receipt->pdf_path);
    Storage::disk('local')->assertExists($receipt->xml_path);

    // Owner and HR can download; stranger gets 403
    $this->actingAs($requester)->get("/viaticos/comprobantes/{$receipt->id}/pdf")->assertOk();
    $this->actingAs($hr)->get("/viaticos/comprobantes/{$receipt->id}/xml")->assertOk();
    $this->actingAs($stranger)->get("/viaticos/comprobantes/{$receipt->id}/pdf")->assertForbidden();

    // Only HR can settle
    $this->actingAs($requester)->post("/viaticos/{$expense->id}/cerrar")->assertForbidden();
    $this->actingAs($hr)->post("/viaticos/{$expense->id}/cerrar")->assertRedirect();
    expect($expense->fresh()->status)->toBe(ExpenseStatus::Settled);
});

test('receipt upload rejects missing files or invalid mime types', function () {
    Storage::fake('local');

    $user = User::factory()->collaborator()->create();
    $expense = ExpenseRequest::query()->create([
        'user_id' => $user->id,
        'title' => 'Comida cliente',
        'departure_date' => '2027-04-15',
        'return_date' => '2027-04-15',
        'requested_amount' => 800,
        'status' => ExpenseStatus::Approved,
    ]);

    $this->actingAs($user)
        ->from('/viaticos')
        ->post("/viaticos/{$expense->id}/comprobantes", [
            'concept' => 'Restaurante',
            'amount' => 600,
        ])
        ->assertSessionHasErrors('pdf_file');

    $this->actingAs($user)
        ->from('/viaticos')
        ->post("/viaticos/{$expense->id}/comprobantes", [
            'concept' => 'Restaurante',
            'amount' => 600,
            'pdf_file' => UploadedFile::fake()->image('ticket.jpg'),
        ])
        ->assertSessionHasErrors('pdf_file');
});
