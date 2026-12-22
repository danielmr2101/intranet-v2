<?php

namespace App\Http\Controllers\Reportes;

use App\Domains\Reportes\Jobs\ProcessReportImportJob;
use App\Domains\Reportes\Models\ReportImport;
use App\Domains\Reportes\Requests\ImportReportRequest;
use App\Domains\Reportes\Services\LiveMetricsService;
use App\Domains\Reportes\Services\ReportExportService;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    public function index(LiveMetricsService $metricsService): Response
    {
        Gate::authorize('view-reports');

        $imports = ReportImport::query()
            ->with('creator:id,name')
            ->latest()
            ->limit(15)
            ->get()
            ->map(fn (ReportImport $imp): array => [
                'id' => $imp->id,
                'name' => $imp->name,
                'original_filename' => $imp->original_filename,
                'status' => $imp->status,
                'total_rows' => $imp->total_rows,
                'headers' => $imp->headers ?? [],
                'preview_rows' => $imp->preview_rows ?? [],
                'summary' => $imp->summary ?? [],
                'error_message' => $imp->error_message,
                'creator_name' => $imp->creator?->name,
                'created_at' => $imp->created_at?->format('d/m/Y H:i'),
            ]);

        return Inertia::render('Reportes/Index', [
            'metrics' => $metricsService->gather(),
            'imports' => $imports,
        ]);
    }

    public function import(ImportReportRequest $request): RedirectResponse
    {
        $file = $request->file('file');
        $path = $file->store('report-imports', 'local');

        $import = ReportImport::query()->create([
            'name' => $request->string('name')->toString(),
            'original_filename' => $file->getClientOriginalName(),
            'file_path' => $path,
            'status' => 'queued',
            'created_by' => $request->user()->id,
        ]);

        ProcessReportImportJob::dispatch($import->id);

        return back()->with('success', 'Importación enviada a cola para procesamiento.');
    }

    public function exportExcel(LiveMetricsService $metricsService, ReportExportService $exporter): HttpResponse
    {
        Gate::authorize('view-reports');

        $content = $exporter->toExcelXml($metricsService->gather());

        return response($content, 200, [
            'Content-Type' => 'application/vnd.ms-excel; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="intranet-metricas.xls"',
        ]);
    }

    public function exportPdf(LiveMetricsService $metricsService, ReportExportService $exporter): HttpResponse
    {
        Gate::authorize('view-reports');

        $pdf = $exporter->toPdfBinary($metricsService->gather());

        return response($pdf, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="intranet-metricas.pdf"',
        ]);
    }
}
