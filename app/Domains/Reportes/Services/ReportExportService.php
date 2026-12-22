<?php

namespace App\Domains\Reportes\Services;

class ReportExportService
{
    /**
     * Build a SpreadsheetML (.xls) XML document readable by Microsoft Excel and LibreOffice.
     *
     * @param  array<string, mixed>  $metrics
     */
    public function toExcelXml(array $metrics): string
    {
        $rows = [
            ['Indicador', 'Valor'],
            ['Generado', (string) $metrics['generated_at']],
            ['Colaboradores activos', (string) $metrics['kpis']['active_users']],
            ['Equipos activos', (string) $metrics['kpis']['active_teams']],
            ['Citas totales', (string) $metrics['kpis']['appointments_total']],
            ['Citas hoy', (string) $metrics['kpis']['appointments_today']],
            ['Llamadas en recepción', (string) $metrics['kpis']['calls_total']],
            ['Documentos registrados', (string) $metrics['kpis']['documents_total']],
            ['Reservas de flotilla', (string) $metrics['kpis']['fleet_reservations_total']],
            ['Encuestas QR recibidas', (string) $metrics['satisfaction']['surveys_count']],
            ['Calificación general promedio', (string) $metrics['satisfaction']['overall_avg']],
            ['Vacaciones aprobadas', (string) $metrics['hr']['leaves_approved']],
            ['Viáticos solicitados (MXN)', (string) $metrics['hr']['expenses_requested_sum']],
        ];

        $xmlRows = '';
        foreach ($rows as $row) {
            $label = htmlspecialchars($row[0], ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $value = htmlspecialchars($row[1], ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $type = is_numeric($row[1]) ? 'Number' : 'String';
            $xmlRows .= "<Row><Cell><Data ss:Type=\"String\">{$label}</Data></Cell><Cell><Data ss:Type=\"{$type}\">{$value}</Data></Cell></Row>\n";
        }

        return <<<XML
<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Metricas Intranet">
  <Table>
   {$xmlRows}
  </Table>
 </Worksheet>
</Workbook>
XML;
    }

    /**
     * Build a minimal, standards-compliant PDF 1.4 binary document with live metrics.
     *
     * @param  array<string, mixed>  $metrics
     */
    public function toPdfBinary(array $metrics): string
    {
        $lines = [
            'Intranet v2 - Reporte Ejecutivo de Metricas',
            "Generado: {$metrics['generated_at']}",
            '--------------------------------------------------',
            "Colaboradores activos: {$metrics['kpis']['active_users']}",
            "Equipos activos: {$metrics['kpis']['active_teams']}",
            "Citas totales: {$metrics['kpis']['appointments_total']} (Hoy: {$metrics['kpis']['appointments_today']})",
            "Llamadas en recepcion: {$metrics['kpis']['calls_total']}",
            "Documentos registrados: {$metrics['kpis']['documents_total']}",
            "Reservas de flotilla: {$metrics['kpis']['fleet_reservations_total']}",
            "Encuestas QR: {$metrics['satisfaction']['surveys_count']} | Promedio: {$metrics['satisfaction']['overall_avg']}/5",
            "Vacaciones aprobadas: {$metrics['hr']['leaves_approved']} | Pendientes: {$metrics['hr']['leaves_pending']}",
            "Viaticos solicitados (MXN): {$metrics['hr']['expenses_requested_sum']}",
        ];

        $streamLines = ['BT', '/F1 12 Tf', '50 760 Td', '18 TL'];
        foreach ($lines as $idx => $line) {
            $safe = str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $this->asciiSafe($line));
            $streamLines[] = $idx === 0 ? "({$safe}) Tj" : "T* ({$safe}) Tj";
        }
        $streamLines[] = 'ET';
        $stream = implode("\n", $streamLines);
        $streamLen = strlen($stream);

        $objects = [
            "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
            "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
            "4 0 obj\n<< /Length {$streamLen} >>\nstream\n{$stream}\nendstream\nendobj\n",
            "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        ];

        $pdf = "%PDF-1.4\n";
        $offsets = [0];
        foreach ($objects as $obj) {
            $offsets[] = strlen($pdf);
            $pdf .= $obj;
        }

        $xrefOffset = strlen($pdf);
        $count = count($objects) + 1;
        $pdf .= "xref\n0 {$count}\n0000000000 65535 f \n";
        for ($i = 1; $i < $count; $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }

        $pdf .= "trailer\n<< /Size {$count} /Root 1 0 R >>\nstartxref\n{$xrefOffset}\n%%EOF";

        return $pdf;
    }

    private function asciiSafe(string $text): string
    {
        return strtr($text, [
            'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ñ' => 'n',
            'Á' => 'A', 'É' => 'E', 'Í' => 'I', 'Ó' => 'O', 'Ú' => 'U', 'Ñ' => 'N',
        ]);
    }
}
