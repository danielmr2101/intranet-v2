import Pagination from '@/Components/Pagination';
import { Badge } from '@/Components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import AppLayout from '@/Layouts/AppLayout';
import { PaginationMeta } from '@/types';
import { Head } from '@inertiajs/react';

interface AuditItem {
    id: number;
    action: string;
    description: string;
    ip_address: string | null;
    actor: { id: number; name: string } | null;
    created_at: string | null;
}

interface Props {
    logs: AuditItem[];
    pagination: PaginationMeta;
}

export default function AuditIndex({ logs, pagination }: Props) {
    return (
        <AppLayout title="Auditoría">
            <Head title="Auditoría" />

            <div className="space-y-6">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-foreground">Bitácora de Auditoría</h2>
                    <p className="text-sm text-muted-foreground">
                        Registro de eventos críticos de seguridad, usuarios, RRHH y documentos.
                    </p>
                </div>

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Fecha</TableHead>
                            <TableHead>Usuario</TableHead>
                            <TableHead>Acción</TableHead>
                            <TableHead>Detalle</TableHead>
                            <TableHead>IP</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {logs.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                                    Sin eventos registrados todavía.
                                </TableCell>
                            </TableRow>
                        ) : (
                            logs.map((log) => (
                                <TableRow key={log.id}>
                                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap tabular-nums">
                                        {log.created_at}
                                    </TableCell>
                                    <TableCell className="font-medium text-foreground">
                                        {log.actor?.name ?? 'Sistema'}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="info" className="font-mono text-[11px]">
                                            {log.action}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-foreground/90">{log.description}</TableCell>
                                    <TableCell className="font-mono text-xs text-muted-foreground">
                                        {log.ip_address ?? '—'}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>

                <Pagination meta={pagination} />
            </div>
        </AppLayout>
    );
}
