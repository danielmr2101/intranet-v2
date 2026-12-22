<?php

namespace App\Domains\Reportes\Jobs;

use App\Domains\Reportes\Models\ReportImport;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;
use Throwable;

class ProcessReportImportJob implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly int $reportImportId,
    ) {}

    public function handle(): void
    {
        $import = ReportImport::query()->find($this->reportImportId);
        if ($import === null) {
            return;
        }

        $import->update(['status' => 'processing']);

        try {
            $raw = Storage::disk('local')->get($import->file_path);
            if ($raw === null) {
                throw new \RuntimeException('No se encontró el archivo importado.');
            }

            // Strip UTF-8 BOM if present
            $raw = preg_replace('/^\xEF\xBB\xBF/', '', $raw) ?? $raw;
            $lines = preg_split("/\r\n|\n|\r/", trim($raw)) ?: [];

            if ($lines === [] || $lines[0] === '') {
                throw new \RuntimeException('El archivo CSV está vacío.');
            }

            $headers = array_map('trim', str_getcsv(array_shift($lines)));
            $previewRows = [];
            $numericSums = [];
            $categoryCounts = [];
            $totalRows = 0;

            foreach ($lines as $line) {
                if (trim($line) === '') {
                    continue;
                }

                $values = str_getcsv($line);
                $row = [];
                foreach ($headers as $idx => $header) {
                    $val = trim((string) ($values[$idx] ?? ''));
                    $row[$header] = $val;

                    if ($val !== '' && is_numeric($val)) {
                        $numericSums[$header] = ($numericSums[$header] ?? 0.0) + (float) $val;
                    }
                }

                $firstCol = $row[$headers[0] ?? ''] ?? '';
                if ($firstCol !== '') {
                    $categoryCounts[$firstCol] = ($categoryCounts[$firstCol] ?? 0) + 1;
                }

                $totalRows++;
                if (count($previewRows) < 25) {
                    $previewRows[] = $row;
                }
            }

            arsort($categoryCounts);

            $import->update([
                'status' => 'completed',
                'total_rows' => $totalRows,
                'headers' => $headers,
                'preview_rows' => $previewRows,
                'summary' => [
                    'numeric_totals' => $numericSums,
                    'top_categories' => array_slice($categoryCounts, 0, 8, true),
                ],
                'processed_at' => now(),
            ]);
        } catch (Throwable $e) {
            $import->update([
                'status' => 'failed',
                'error_message' => $e->getMessage(),
                'processed_at' => now(),
            ]);
        }
    }
}
