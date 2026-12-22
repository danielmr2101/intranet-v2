import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import AppLayout from '@/Layouts/AppLayout';
import { cn } from '@/lib/utils';
import { SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Briefcase,
    CalendarCheck2,
    CalendarDays,
    Car,
    Crown,
    FileSpreadsheet,
    FileText,
    FolderKanban,
    FolderOpen,
    PhoneIncoming,
    Star,
    Upload,
    Users,
} from 'lucide-react';
import { ComponentType, FormEvent, useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

interface MetricsPayload {
    generated_at: string;
    kpis: {
        active_users: number;
        active_teams: number;
        appointments_total: number;
        appointments_today: number;
        calls_total: number;
        documents_total: number;
        fleet_reservations_total: number;
        projects_total?: number;
        clients_vip_total?: number;
    };
    appointments_by_status: { key: string; label: string; count: number }[];
    appointments_by_team: { name: string; color: string; count: number }[];
    projects_by_team?: { name: string; color: string; projects_count: number; avg_progress: number }[];
    clients_by_tier?: { key: string; label: string; count: number }[];
    satisfaction: {
        surveys_count: number;
        overall_avg: number;
        attention_avg: number;
        wait_time_avg: number;
    };
    hr: {
        leaves_pending: number;
        leaves_approved: number;
        expenses_requested_sum: number;
        expenses_settled_count: number;
    };
}

interface ReportImportItem {
    id: number;
    name: string;
    original_filename: string;
    status: string;
    total_rows: number;
    headers: string[];
    preview_rows: Record<string, string>[];
    summary: {
        numeric_totals?: Record<string, number>;
        top_categories?: Record<string, number>;
    };
    error_message: string | null;
    creator_name: string | null;
    created_at: string | null;
}

interface Props {
    metrics: MetricsPayload;
    imports: ReportImportItem[];
}

export default function ReportsIndex({ metrics, imports }: Props) {
    const [selectedImport, setSelectedImport] = useState<ReportImportItem | null>(imports[0] ?? null);
    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;

    const importForm = useForm<{ name: string; file: File | null }>({
        name: '',
        file: null,
    });

    const handleImportSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.post('/reportes/importar', importForm.data, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => importForm.reset(),
        });
    };

    return (
        <AppLayout title="Reportes y Analítica">
            <Head title="Reportes y Analítica" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">
                            Reportes y Métricas en Vivo
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Indicadores en tiempo real desde base de datos, importador CSV en cola y exportación.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button asChild size="sm" variant="outline">
                            <a href="/reportes/exportar/excel">
                                <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                                <span>Exportar Excel (.xls)</span>
                            </a>
                        </Button>
                        <Button asChild size="sm">
                            <a href="/reportes/exportar/pdf">
                                <FileText className="h-4 w-4" />
                                <span>Exportar PDF (.pdf)</span>
                            </a>
                        </Button>
                    </div>
                </div>

                {/* Live KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                    <KpiCard label="Colaboradores" value={metrics.kpis.active_users} icon={Users} />
                    <KpiCard label="Equipos" value={metrics.kpis.active_teams} icon={Briefcase} />
                    <KpiCard label="Citas Totales" value={metrics.kpis.appointments_total} icon={CalendarDays} />
                    <KpiCard label="Citas Hoy" value={metrics.kpis.appointments_today} icon={CalendarCheck2} />
                    <KpiCard label="Llamadas" value={metrics.kpis.calls_total} icon={PhoneIncoming} />
                    <KpiCard label="Documentos" value={metrics.kpis.documents_total} icon={FolderOpen} />
                    <KpiCard label="Flotilla" value={metrics.kpis.fleet_reservations_total} icon={Car} />
                </div>

                {/* Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Citas por Estado */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <BarChart3 className="h-3.5 w-3.5 text-navy-800" />
                                Citas por Estado
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="h-56 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={metrics.appointments_by_status}
                                        margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis
                                            dataKey="label"
                                            tick={{ fontSize: 11, fill: '#64748b' }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            tick={{ fontSize: 11, fill: '#64748b' }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip
                                            cursor={{ fill: '#f1f5f9' }}
                                            contentStyle={{
                                                borderRadius: '0.5rem',
                                                border: '1px solid #e2e8f0',
                                                fontSize: '12px',
                                            }}
                                        />
                                        <Bar dataKey="count" name="Citas" fill="#0f2744" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Citas por Equipo */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Briefcase className="h-3.5 w-3.5 text-navy-800" />
                                Citas por Equipo
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {metrics.appointments_by_team.length === 0 ? (
                                <p className="text-xs text-muted-foreground py-12 text-center">
                                    Sin equipos registrados.
                                </p>
                            ) : (
                                <div className="h-56 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={metrics.appointments_by_team}
                                            margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                            <XAxis
                                                dataKey="name"
                                                tick={{ fontSize: 11, fill: '#64748b' }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <YAxis
                                                allowDecimals={false}
                                                tick={{ fontSize: 11, fill: '#64748b' }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <Tooltip
                                                cursor={{ fill: '#f1f5f9' }}
                                                contentStyle={{
                                                    borderRadius: '0.5rem',
                                                    border: '1px solid #e2e8f0',
                                                    fontSize: '12px',
                                                }}
                                            />
                                            <Bar dataKey="count" name="Citas" radius={[6, 6, 0, 0]}>
                                                {metrics.appointments_by_team.map((entry, idx) => (
                                                    <Cell key={idx} fill={entry.color || '#0f2744'} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Satisfacción & RRHH */}
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Star className="h-3.5 w-3.5 text-gold-600" />
                                Satisfacción QR y RRHH
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="rounded-xl border border-border bg-secondary/40 p-3.5">
                                    <p className="text-xs text-muted-foreground">Encuestas QR</p>
                                    <p className="text-xl font-bold text-foreground tabular-nums mt-0.5">
                                        {metrics.satisfaction.surveys_count}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gold-400/40 bg-gold-50 p-3.5">
                                    <p className="text-xs text-accent-foreground">Promedio General</p>
                                    <p className="text-xl font-bold text-gold-600 tabular-nums mt-0.5 flex items-center gap-1">
                                        {metrics.satisfaction.overall_avg}
                                        <Star className="h-4 w-4 fill-gold-500 text-gold-500" />
                                    </p>
                                </div>
                                <div className="rounded-xl border border-border bg-secondary/40 p-3.5">
                                    <p className="text-xs text-muted-foreground">Vacaciones Aprob.</p>
                                    <p className="text-xl font-bold text-emerald-700 tabular-nums mt-0.5">
                                        {metrics.hr.leaves_approved}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-border bg-secondary/40 p-3.5">
                                    <p className="text-xs text-muted-foreground">Viáticos (MXN)</p>
                                    <p className="text-xl font-bold text-foreground tabular-nums mt-0.5">
                                        ${metrics.hr.expenses_requested_sum.toFixed(0)}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Proyectos (Mi Equipo) y Cartera de Clientes */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <FolderKanban className="h-3.5 w-3.5 text-navy-800" />
                                Avance Promedio de Proyectos por Equipo (%)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {!metrics.projects_by_team || metrics.projects_by_team.length === 0 ? (
                                <p className="text-xs text-muted-foreground py-12 text-center">
                                    Sin equipos o proyectos registrados.
                                </p>
                            ) : (
                                <div className="h-56 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={metrics.projects_by_team}
                                            margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                            <XAxis
                                                dataKey="name"
                                                tick={{ fontSize: 11, fill: '#64748b' }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <YAxis
                                                domain={[0, 100]}
                                                tick={{ fontSize: 11, fill: '#64748b' }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <Tooltip
                                                cursor={{ fill: '#f1f5f9' }}
                                                contentStyle={{
                                                    borderRadius: '0.5rem',
                                                    border: '1px solid #e2e8f0',
                                                    fontSize: '12px',
                                                }}
                                            />
                                            <Bar dataKey="avg_progress" name="Avance %" radius={[6, 6, 0, 0]}>
                                                {metrics.projects_by_team.map((entry, idx) => (
                                                    <Cell key={idx} fill={entry.color || '#0f2744'} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Crown className="h-3.5 w-3.5 text-gold-600" />
                                Cartera de Clientes por Nivel
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {!metrics.clients_by_tier || metrics.clients_by_tier.length === 0 ? (
                                <p className="text-xs text-muted-foreground py-12 text-center">
                                    Sin clientes registrados.
                                </p>
                            ) : (
                                <div className="h-56 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={metrics.clients_by_tier}
                                            margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                            <XAxis
                                                dataKey="label"
                                                tick={{ fontSize: 11, fill: '#64748b' }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <YAxis
                                                allowDecimals={false}
                                                tick={{ fontSize: 11, fill: '#64748b' }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <Tooltip
                                                cursor={{ fill: '#f1f5f9' }}
                                                contentStyle={{
                                                    borderRadius: '0.5rem',
                                                    border: '1px solid #e2e8f0',
                                                    fontSize: '12px',
                                                }}
                                            />
                                            <Bar dataKey="count" name="Clientes" radius={[6, 6, 0, 0]}>
                                                {metrics.clients_by_tier.map((entry, idx) => (
                                                    <Cell
                                                        key={idx}
                                                        fill={entry.key === 'vip' ? '#c89b3c' : '#16365d'}
                                                    />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* CSV Importer */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Upload className="h-3.5 w-3.5" />
                                Importar CSV en Cola
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <form onSubmit={handleImportSubmit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="rep-name">Nombre del reporte</Label>
                                    <Input
                                        id="rep-name"
                                        type="text"
                                        required
                                        value={importForm.data.name}
                                        onChange={(e) => importForm.setData('name', e.target.value)}
                                        placeholder="Ej. Cobranza Q4"
                                    />
                                    {pageErrors.name && (
                                        <p className="text-xs text-destructive">{pageErrors.name}</p>
                                    )}
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="rep-file">Archivo CSV</Label>
                                    <Input
                                        id="rep-file"
                                        type="file"
                                        accept=".csv,.txt,text/csv"
                                        required
                                        onChange={(e) => importForm.setData('file', e.target.files?.[0] ?? null)}
                                        className="text-xs"
                                    />
                                    {pageErrors.file && (
                                        <p className="text-xs text-destructive">{pageErrors.file}</p>
                                    )}
                                </div>
                                <Button type="submit" className="w-full">
                                    Encolar Importación
                                </Button>
                            </form>

                            {imports.length > 0 && (
                                <div className="pt-3 border-t border-border space-y-1.5">
                                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                                        Historial
                                    </p>
                                    {imports.map((imp) => (
                                        <button
                                            key={imp.id}
                                            type="button"
                                            onClick={() => setSelectedImport(imp)}
                                            className={cn(
                                                'w-full text-left rounded-lg border px-3 py-2 text-xs cursor-pointer flex items-center justify-between transition-colors',
                                                selectedImport?.id === imp.id
                                                    ? 'border-navy-800 bg-navy-50'
                                                    : 'border-border hover:bg-secondary/50'
                                            )}
                                        >
                                            <span className="font-semibold text-foreground truncate">{imp.name}</span>
                                            <Badge variant="secondary" className="text-[10px] shrink-0 tabular-nums">
                                                {imp.status} ({imp.total_rows})
                                            </Badge>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Preview Table + Imported Chart */}
                    <Card className="lg:col-span-2">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Vista Previa de Importación
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {selectedImport ? (
                                <div className="space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                        <span>
                                            <strong className="text-foreground">{selectedImport.name}</strong> (
                                            {selectedImport.original_filename})
                                        </span>
                                        <span className="tabular-nums">
                                            Estado: <strong className="text-foreground">{selectedImport.status}</strong> ·{' '}
                                            {selectedImport.total_rows} filas
                                        </span>
                                    </div>

                                    {selectedImport.summary?.top_categories &&
                                        Object.keys(selectedImport.summary.top_categories).length > 0 && (
                                            <div className="rounded-xl bg-secondary/40 border border-border p-4 space-y-2">
                                                <p className="text-xs font-semibold text-muted-foreground">
                                                    Distribución (1.ª columna)
                                                </p>
                                                {Object.entries(selectedImport.summary.top_categories).map(
                                                    ([cat, cnt]) => (
                                                        <div key={cat} className="flex items-center gap-3 text-xs">
                                                            <span className="w-32 truncate text-foreground">{cat}</span>
                                                            <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                                                                <div
                                                                    className="h-full bg-navy-800 rounded-full"
                                                                    style={{
                                                                        width: `${
                                                                            (cnt /
                                                                                Math.max(1, selectedImport.total_rows)) *
                                                                            100
                                                                        }%`,
                                                                    }}
                                                                />
                                                            </div>
                                                            <span className="font-bold text-foreground tabular-nums">
                                                                {cnt}
                                                            </span>
                                                        </div>
                                                    )
                                                )}
                                            </div>
                                        )}

                                    {selectedImport.headers.length > 0 && (
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    {selectedImport.headers.map((h) => (
                                                        <TableHead key={h}>{h}</TableHead>
                                                    ))}
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {selectedImport.preview_rows.map((row, idx) => (
                                                    <TableRow key={idx}>
                                                        {selectedImport.headers.map((h) => (
                                                            <TableCell key={h} className="text-xs">
                                                                {row[h] ?? ''}
                                                            </TableCell>
                                                        ))}
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    )}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground py-6">
                                    Sube un archivo CSV para procesar y visualizar sus datos.
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}

function KpiCard({
    label,
    value,
    icon: Icon,
}: {
    label: string;
    value: number;
    icon: ComponentType<{ className?: string }>;
}) {
    return (
        <Card>
            <CardContent className="p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                    <p className="text-[11px] font-medium text-muted-foreground truncate">{label}</p>
                    <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">{value}</p>
                </div>
                <div className="h-8 w-8 rounded-lg bg-navy-50 text-navy-900 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4" />
                </div>
            </CardContent>
        </Card>
    );
}
