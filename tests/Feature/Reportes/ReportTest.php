<?php

use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Agenda\Models\Appointment;
use App\Domains\Reportes\Jobs\ProcessReportImportJob;
use App\Domains\Reportes\Models\ReportImport;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are redirected to login when accessing reports', function () {
    $this->get('/reportes')->assertRedirect('/login');
});

test('only authorized roles can access reports and live metrics reflect database state', function () {
    $collaborator = User::factory()->collaborator()->create();
    $reception = User::factory()->reception()->create();
    $lead = User::factory()->teamLead()->create();

    $this->actingAs($collaborator)->get('/reportes')->assertForbidden();
    $this->actingAs($reception)->get('/reportes')->assertForbidden();

    Appointment::query()->create([
        'title' => 'Cita Métrica',
        'client_name' => 'Cliente',
        'starts_at' => today()->setTime(10, 0),
        'ends_at' => today()->setTime(11, 0),
        'status' => AppointmentStatus::Scheduled,
    ]);

    $this->actingAs($lead)
        ->get('/reportes')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Reportes/Index')
            ->where('metrics.kpis.appointments_total', 1)
            ->where('metrics.kpis.appointments_today', 1)
        );
});

test('csv import dispatches queued job and parses rows and summary', function () {
    Storage::fake('local');
    Queue::fake();

    $admin = User::factory()->superAdmin()->create();
    $csv = "Equipo,Monto\nCorporativo,1500\nLitigio,2500\nCorporativo,1000\n";
    $file = UploadedFile::fake()->createWithContent('ingresos.csv', $csv);

    $this->actingAs($admin)
        ->post('/reportes/importar', [
            'name' => 'Ingresos Mensuales',
            'file' => $file,
        ])
        ->assertRedirect();

    $import = ReportImport::query()->where('name', 'Ingresos Mensuales')->firstOrFail();
    expect($import->status)->toBe('queued');

    Queue::assertPushed(ProcessReportImportJob::class, fn ($job) => $job->reportImportId === $import->id);

    // Run job synchronously to verify parsing logic
    (new ProcessReportImportJob($import->id))->handle();

    $import->refresh();
    expect($import->status)->toBe('completed');
    expect($import->total_rows)->toBe(3);
    expect($import->headers)->toBe(['Equipo', 'Monto']);
    expect($import->summary['numeric_totals']['Monto'])->toEqual(5000);
    expect($import->summary['top_categories']['Corporativo'])->toBe(2);
});

test('excel and pdf exports return valid downloadable responses', function () {
    $hr = User::factory()->hrAdmin()->create();

    $excel = $this->actingAs($hr)->get('/reportes/exportar/excel');
    $excel->assertOk();
    expect($excel->headers->get('content-type'))->toContain('application/vnd.ms-excel');
    expect($excel->getContent())->toContain('<Workbook');

    $pdf = $this->actingAs($hr)->get('/reportes/exportar/pdf');
    $pdf->assertOk();
    expect($pdf->headers->get('content-type'))->toContain('application/pdf');
    expect(str_starts_with($pdf->getContent(), '%PDF-1.4'))->toBeTrue();
});
