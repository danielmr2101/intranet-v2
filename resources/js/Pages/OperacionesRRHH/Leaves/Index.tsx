import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent } from '@/Components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import AppLayout from '@/Layouts/AppLayout';
import { SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { CalendarClock, Check, Plus, XCircle } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface LeaveTypeOption {
    value: string;
    label: string;
}

interface LeaveItem {
    id: number;
    type: string;
    type_label: string;
    start_date: string;
    end_date: string;
    days_count: number;
    reason: string | null;
    status: string;
    status_label: string;
    rejection_reason: string | null;
    requester: {
        id: number;
        name: string;
        team: { name: string; color: string } | null;
    } | null;
    can_approve: boolean;
    can_reject: boolean;
}

interface Props {
    vacationBalance: number;
    myRequests: LeaveItem[];
    pendingApprovals: LeaveItem[];
    leaveTypes: LeaveTypeOption[];
}

const STATUS_VARIANTS: Record<string, 'warning' | 'info' | 'success' | 'destructive' | 'secondary'> = {
    pending_leader: 'warning',
    pending_hr: 'info',
    approved: 'success',
    rejected: 'destructive',
};

const selectClassName =
    'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function LeavesIndex({
    vacationBalance,
    myRequests,
    pendingApprovals,
    leaveTypes,
}: Props) {
    const [modalOpen, setModalOpen] = useState(false);
    const [rejectTarget, setRejectTarget] = useState<LeaveItem | null>(null);
    const [rejectionReason, setRejectionReason] = useState('');

    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;
    const { data, setData, errors: formErrors, processing, clearErrors, reset } = useForm({
        type: 'vacation',
        start_date: '',
        end_date: '',
        reason: '',
    });
    const errors = { ...pageErrors, ...formErrors };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.post('/vacaciones', data, {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setModalOpen(false);
            },
        });
    };

    const handleRejectSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!rejectTarget) return;

        router.post(
            `/vacaciones/${rejectTarget.id}/rechazar`,
            { rejection_reason: rejectionReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectTarget(null);
                    setRejectionReason('');
                },
            }
        );
    };

    return (
        <AppLayout title="Vacaciones y Permisos">
            <Head title="Vacaciones y Permisos" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Vacaciones y Permisos</h2>
                        <p className="text-sm text-muted-foreground">
                            Cálculo automático de días hábiles, validación de saldo y aprobación jerárquica (Líder →
                            RRHH).
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <Badge variant="success" className="py-1.5 px-3 text-xs tabular-nums">
                            Saldo disponible: {vacationBalance} día(s)
                        </Badge>
                        <Button
                            type="button"
                            onClick={() => {
                                clearErrors();
                                setModalOpen(true);
                            }}
                        >
                            <Plus className="h-4 w-4" />
                            <span>Nueva Solicitud</span>
                        </Button>
                    </div>
                </div>

                {/* Pending Approvals */}
                {pendingApprovals.length > 0 && (
                    <section className="space-y-3">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Pendientes por Aprobar ({pendingApprovals.length})
                        </h3>
                        <div className="space-y-3">
                            {pendingApprovals.map((item) => (
                                <Card key={item.id} className="border-gold-400/50 bg-gold-50/30">
                                    <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge variant={STATUS_VARIANTS[item.status] ?? 'secondary'}>
                                                    {item.status_label}
                                                </Badge>
                                                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                                                    {item.type_label} · {item.days_count} día(s) hábil(es)
                                                </span>
                                            </div>
                                            <h4 className="font-bold text-foreground">
                                                {item.requester?.name ?? 'Colaborador'}
                                            </h4>
                                            <p className="text-sm text-muted-foreground">
                                                Del {item.start_date} al {item.end_date}
                                                {item.reason ? ` · "${item.reason}"` : ''}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            {item.can_approve && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    onClick={() =>
                                                        router.post(
                                                            `/vacaciones/${item.id}/aprobar`,
                                                            {},
                                                            { preserveScroll: true }
                                                        )
                                                    }
                                                >
                                                    <Check className="h-3.5 w-3.5" />
                                                    <span>Aprobar</span>
                                                </Button>
                                            )}
                                            {item.can_reject && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    className="text-destructive border-red-200 hover:bg-red-50"
                                                    onClick={() => {
                                                        setRejectTarget(item);
                                                        setRejectionReason('');
                                                    }}
                                                >
                                                    <XCircle className="h-3.5 w-3.5" />
                                                    <span>Rechazar</span>
                                                </Button>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </section>
                )}

                {/* My Requests */}
                <section className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Mis Solicitudes ({myRequests.length})
                    </h3>
                    {myRequests.length === 0 ? (
                        <Card>
                            <CardContent className="p-10 text-center space-y-3">
                                <div className="mx-auto h-11 w-11 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                                    <CalendarClock className="h-5 w-5" />
                                </div>
                                <p className="text-sm font-semibold text-foreground">
                                    No has enviado solicitudes todavía
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-3">
                            {myRequests.map((item) => (
                                <Card key={item.id}>
                                    <CardContent className="p-5 space-y-1.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <Badge variant={STATUS_VARIANTS[item.status] ?? 'secondary'}>
                                                {item.status_label}
                                            </Badge>
                                            <span className="text-xs font-medium text-muted-foreground tabular-nums">
                                                {item.days_count} día(s) hábil(es)
                                            </span>
                                        </div>
                                        <h4 className="font-bold text-foreground">
                                            {item.type_label}: {item.start_date} – {item.end_date}
                                        </h4>
                                        {item.reason && <p className="text-sm text-muted-foreground">{item.reason}</p>}
                                        {item.rejection_reason && (
                                            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 inline-block">
                                                Motivo de rechazo: {item.rejection_reason}
                                            </p>
                                        )}
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* Modal Nueva Solicitud */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Nueva Solicitud</DialogTitle>
                        <DialogDescription>
                            Selecciona el tipo de permiso y las fechas solicitadas.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="leave-type">Tipo</Label>
                            <select
                                id="leave-type"
                                value={data.type}
                                onChange={(e) => setData('type', e.target.value)}
                                className={selectClassName}
                            >
                                {leaveTypes.map((t) => (
                                    <option key={t.value} value={t.value}>
                                        {t.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="leave-start">Inicio</Label>
                                <Input
                                    id="leave-start"
                                    type="date"
                                    required
                                    value={data.start_date}
                                    onChange={(e) => setData('start_date', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="leave-end">Fin</Label>
                                <Input
                                    id="leave-end"
                                    type="date"
                                    required
                                    value={data.end_date}
                                    onChange={(e) => setData('end_date', e.target.value)}
                                />
                            </div>
                        </div>
                        {errors.start_date && <p className="text-xs text-destructive">{errors.start_date}</p>}
                        {errors.end_date && <p className="text-xs text-destructive">{errors.end_date}</p>}

                        <div className="space-y-1.5">
                            <Label htmlFor="leave-reason">Motivo / Comentarios (opcional)</Label>
                            <Textarea
                                id="leave-reason"
                                rows={2}
                                value={data.reason}
                                onChange={(e) => setData('reason', e.target.value)}
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={processing}>
                                Enviar solicitud
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Rechazar */}
            <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Rechazar Solicitud</DialogTitle>
                        <DialogDescription>
                            Indica el motivo del rechazo para {rejectTarget?.requester?.name}.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleRejectSubmit} className="space-y-4">
                        <Textarea
                            rows={3}
                            required
                            minLength={5}
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Motivo del rechazo..."
                        />
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>
                                Volver
                            </Button>
                            <Button type="submit" variant="destructive">
                                Confirmar rechazo
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
