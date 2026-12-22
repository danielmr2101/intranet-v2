import Pagination from '@/Components/Pagination';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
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
import { cn } from '@/lib/utils';
import { AppointmentItem, AppointmentStatus, PaginationMeta, SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Calendar,
    CalendarCheck2,
    CalendarDays,
    CalendarOff,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock,
    Copy,
    Crown,
    DoorOpen,
    ExternalLink,
    Pencil,
    Plus,
    Printer,
    QrCode,
    Sparkles,
    UserCheck,
    XCircle,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { FormEvent, useMemo, useState } from 'react';

interface RoomOption {
    id: number;
    name: string;
    capacity: number;
}

interface TeamOption {
    id: number;
    name: string;
    color: string;
}

interface LawyerOption {
    id: number;
    name: string;
    team_id: number | null;
}

type AgendaView = 'today' | 'active' | 'cancelled' | 'calendar';

interface ApprovedLeaveNotice {
    id: number;
    user_name: string | null;
    type_label: string;
    start_date: string;
    end_date: string;
}

interface ClientQuickOption {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    team_id: number | null;
    tier: string;
    tier_label: string;
    preferences: string | null;
}

interface Props {
    appointments: AppointmentItem[];
    pagination?: PaginationMeta | null;
    activeView: AgendaView;
    approvedLeaves?: ApprovedLeaveNotice[];
    rooms: RoomOption[];
    teams: TeamOption[];
    lawyers: LawyerOption[];
    clients?: ClientQuickOption[];
}

const VIEW_TABS: { key: AgendaView; label: string; icon: typeof CalendarDays }[] = [
    { key: 'today', label: 'Citas de hoy', icon: Clock },
    { key: 'active', label: 'Activas', icon: CalendarCheck2 },
    { key: 'cancelled', label: 'Canceladas', icon: CalendarOff },
    { key: 'calendar', label: 'Calendario', icon: Calendar },
];

const STATUS_VARIANTS: Record<AppointmentStatus, 'info' | 'warning' | 'success' | 'secondary' | 'destructive'> = {
    scheduled: 'info',
    in_reception: 'warning',
    in_room: 'success',
    completed: 'secondary',
    cancelled: 'destructive',
};

const selectClassName =
    'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function defaultDateTimeRange(): { start: string; end: string } {
    const now = new Date();
    now.setMinutes(0, 0, 0);
    now.setHours(now.getHours() + 1);
    const end = new Date(now.getTime() + 60 * 60 * 1000);

    const fmt = (d: Date) => {
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    return { start: fmt(now), end: fmt(end) };
}

export default function AgendaIndex({
    appointments,
    pagination = null,
    activeView,
    approvedLeaves = [],
    rooms,
    teams,
    lawyers,
    clients = [],
}: Props) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [cancelTarget, setCancelTarget] = useState<AppointmentItem | null>(null);
    const [cancelReason, setCancelReason] = useState('');
    const [qrTarget, setQrTarget] = useState<AppointmentItem | null>(null);
    const [copiedQr, setCopiedQr] = useState(false);
    const [calendarMonth, setCalendarMonth] = useState(() => {
        const d = new Date();
        return new Date(d.getFullYear(), d.getMonth(), 1);
    });

    const defaults = defaultDateTimeRange();
    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;
    const { data, setData, errors: formErrors, processing, clearErrors } = useForm({
        title: '',
        client_name: '',
        client_email: '',
        client_phone: '',
        room_id: '',
        team_id: '',
        lawyer_id: '',
        starts_at: defaults.start,
        ends_at: defaults.end,
        notes: '',
    });
    const errors = { ...pageErrors, ...formErrors };

    const matchedModalClient = useMemo(() => {
        const q = data.client_name.trim().toLowerCase();
        if (!q) return null;
        return clients.find((c) => c.name.trim().toLowerCase() === q) ?? null;
    }, [clients, data.client_name]);

    const handleClientNameChange = (value: string) => {
        const match = clients.find((c) => c.name.trim().toLowerCase() === value.trim().toLowerCase());
        setData((prev) => ({
            ...prev,
            client_name: value,
            client_phone: !prev.client_phone && match?.phone ? match.phone : prev.client_phone,
            client_email: !prev.client_email && match?.email ? match.email : prev.client_email,
            team_id: !prev.team_id && match?.team_id ? String(match.team_id) : prev.team_id,
        }));
    };

    const switchView = (view: AgendaView) => {
        router.get('/agenda', { view }, { preserveState: true, preserveScroll: true });
    };

    const openCreate = () => {
        const range = defaultDateTimeRange();
        setEditingId(null);
        clearErrors();
        setData({
            title: '',
            client_name: '',
            client_email: '',
            client_phone: '',
            room_id: '',
            team_id: '',
            lawyer_id: '',
            starts_at: range.start,
            ends_at: range.end,
            notes: '',
        });
        setModalOpen(true);
    };

    const openEdit = (item: AppointmentItem) => {
        setEditingId(item.id);
        clearErrors();
        setData({
            title: item.title,
            client_name: item.client_name,
            client_email: item.client_email ?? '',
            client_phone: item.client_phone ?? '',
            room_id: item.room_id ? String(item.room_id) : '',
            team_id: item.team_id ? String(item.team_id) : '',
            lawyer_id: item.lawyer_id ? String(item.lawyer_id) : '',
            starts_at: item.starts_at,
            ends_at: item.ends_at,
            notes: item.notes ?? '',
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        const payload = {
            title: data.title,
            client_name: data.client_name,
            client_email: data.client_email || null,
            client_phone: data.client_phone || null,
            room_id: data.room_id ? Number(data.room_id) : null,
            team_id: data.team_id ? Number(data.team_id) : null,
            lawyer_id: data.lawyer_id ? Number(data.lawyer_id) : null,
            starts_at: data.starts_at,
            ends_at: data.ends_at,
            notes: data.notes || null,
        };

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                setEditingId(null);
            },
        };

        if (editingId !== null) {
            router.put(`/agenda/${editingId}`, payload, options);
        } else {
            router.post('/agenda', payload, options);
        }
    };

    const handleStatusChange = (id: number, status: AppointmentStatus) => {
        router.post(`/agenda/${id}/estado`, { status }, { preserveScroll: true });
    };

    const handleCancelSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!cancelTarget) return;

        router.post(
            `/agenda/${cancelTarget.id}/cancelar`,
            { cancellation_reason: cancelReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setCancelTarget(null);
                    setCancelReason('');
                },
            }
        );
    };

    const calendarDays = useMemo(() => {
        const year = calendarMonth.getFullYear();
        const month = calendarMonth.getMonth();
        const firstDay = new Date(year, month, 1);
        const startOffset = (firstDay.getDay() + 6) % 7;
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const cells: { dateKey: string | null; dayNumber: number | null; items: AppointmentItem[] }[] = [];
        for (let i = 0; i < startOffset; i++) {
            cells.push({ dateKey: null, dayNumber: null, items: [] });
        }
        for (let day = 1; day <= daysInMonth; day++) {
            const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const items = appointments.filter((a) => a.starts_at.startsWith(key));
            cells.push({ dateKey: key, dayNumber: day, items });
        }
        return cells;
    }, [calendarMonth, appointments]);

    return (
        <AppLayout title="Agenda">
            <Head title="Agenda" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Agenda de Citas</h2>
                        <p className="text-sm text-muted-foreground">
                            Control de citas con validación automática de empalmes por sala, equipo y abogado.
                        </p>
                    </div>
                    <Button type="button" onClick={openCreate}>
                        <Plus className="h-4 w-4" />
                        <span>Nueva Cita</span>
                    </Button>
                </div>

                {/* Aviso de ausencias */}
                {approvedLeaves.length > 0 && (
                    <Card className="border-amber-200 bg-amber-50/70">
                        <CardContent className="p-4 space-y-2">
                            <div className="flex items-center gap-2 text-amber-900">
                                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                                <p className="text-xs font-bold uppercase tracking-wider">
                                    Aviso de Ausencias / Vacaciones Aprobadas
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {approvedLeaves.map((leave) => (
                                    <Badge
                                        key={leave.id}
                                        variant="warning"
                                        className="bg-white/90 font-normal py-1 px-2.5"
                                    >
                                        <strong className="font-semibold">{leave.user_name}</strong>: {leave.type_label} (
                                        {leave.start_date} – {leave.end_date})
                                    </Badge>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* View Tabs */}
                <div className="border-b border-border overflow-x-auto">
                    <nav className="flex gap-1 min-w-max" aria-label="Vistas de agenda">
                        {VIEW_TABS.map((t) => {
                            const isActive = activeView === t.key;
                            const Icon = t.icon;
                            return (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => switchView(t.key)}
                                    className={cn(
                                        'inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer',
                                        isActive
                                            ? 'border-navy-900 text-navy-900 font-semibold'
                                            : 'border-transparent text-muted-foreground hover:text-foreground hover:border-slate-300'
                                    )}
                                >
                                    <Icon className={cn('h-4 w-4', isActive ? 'text-gold-600' : 'text-muted-foreground')} />
                                    <span>{t.label}</span>
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Calendar View */}
                {activeView === 'calendar' ? (
                    <Card>
                        <CardHeader className="pb-4 flex flex-row items-center justify-between space-y-0">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setCalendarMonth(
                                        (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                                    )
                                }
                            >
                                <ChevronLeft className="h-4 w-4" />
                                <span>Anterior</span>
                            </Button>
                            <CardTitle className="text-base font-bold capitalize">
                                {calendarMonth.toLocaleDateString('es-MX', {
                                    month: 'long',
                                    year: 'numeric',
                                })}
                            </CardTitle>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setCalendarMonth(
                                        (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                                    )
                                }
                            >
                                <span>Siguiente</span>
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
                                    <div key={d} className="py-1">
                                        {d}
                                    </div>
                                ))}
                            </div>

                            <div className="grid grid-cols-7 gap-2">
                                {calendarDays.map((cell, idx) => (
                                    <div
                                        key={cell.dateKey ?? `empty-${idx}`}
                                        className={cn(
                                            'min-h-24 rounded-lg border p-2 text-xs',
                                            cell.dayNumber
                                                ? 'border-border bg-slate-50/50'
                                                : 'border-transparent bg-transparent'
                                        )}
                                    >
                                        {cell.dayNumber && (
                                            <>
                                                <p className="font-semibold text-foreground mb-1 tabular-nums">
                                                    {cell.dayNumber}
                                                </p>
                                                <div className="space-y-1">
                                                    {cell.items.slice(0, 3).map((item) => (
                                                        <div
                                                            key={item.id}
                                                            className="px-1.5 py-0.5 rounded text-[11px] font-medium text-white truncate"
                                                            style={{
                                                                backgroundColor: item.team?.color ?? '#0f2744',
                                                            }}
                                                            title={`${item.starts_label} · ${item.title}`}
                                                        >
                                                            {item.starts_at.slice(11, 16)} {item.title}
                                                        </div>
                                                    ))}
                                                    {cell.items.length > 3 && (
                                                        <p className="text-[10px] text-muted-foreground">
                                                            +{cell.items.length - 3} más
                                                        </p>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                ) : appointments.length === 0 ? (
                    <Card>
                        <CardContent className="p-10 text-center space-y-3">
                            <div className="mx-auto h-11 w-11 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                                <CalendarDays className="h-5 w-5" />
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm font-semibold text-foreground">No hay citas en esta vista</p>
                                <p className="text-xs text-muted-foreground">
                                    Crea una nueva cita o cambia de pestaña para revisar el historial.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-3">
                        {appointments.map((item) => (
                            <Card key={item.id} className="transition-colors hover:border-slate-300">
                                <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge variant={STATUS_VARIANTS[item.status]}>
                                                {item.status_label}
                                            </Badge>
                                            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
                                                <Clock className="h-3.5 w-3.5" />
                                                {item.starts_label} – {item.ends_label}
                                            </span>
                                            {item.team && (
                                                <span
                                                    className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-white"
                                                    style={{ backgroundColor: item.team.color }}
                                                >
                                                    {item.team.name}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="text-base font-bold text-foreground">{item.title}</h3>
                                            {item.client_profile && (
                                                <Badge
                                                    variant={item.client_profile.tier === 'vip' ? 'gold' : 'info'}
                                                    className="text-[10px] py-0"
                                                >
                                                    {item.client_profile.tier === 'vip' && (
                                                        <Crown className="h-2.5 w-2.5" />
                                                    )}
                                                    <span>{item.client_profile.tier_label}</span>
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            Cliente:{' '}
                                            <span className="font-medium text-foreground">{item.client_name}</span>
                                            {item.room ? ` · Sala: ${item.room.name}` : ''}
                                            {item.lawyer ? ` · Abogado: ${item.lawyer.name}` : ''}
                                        </p>
                                        {item.client_profile?.preferences && (
                                            <p className="text-xs text-accent-foreground bg-gold-50 border border-gold-400/40 rounded-md px-2.5 py-1 inline-flex items-center gap-1">
                                                <Sparkles className="h-3 w-3 text-gold-600 shrink-0" />
                                                <span>{item.client_profile.preferences}</span>
                                            </p>
                                        )}

                                        {item.status === 'cancelled' && item.cancellation_reason && (
                                            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 inline-block">
                                                Motivo de cancelación: {item.cancellation_reason}
                                            </p>
                                        )}
                                    </div>

                                    {item.can_edit && item.status !== 'cancelled' && item.status !== 'completed' && (
                                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                                            {item.status === 'scheduled' && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="gold"
                                                    onClick={() => handleStatusChange(item.id, 'in_reception')}
                                                >
                                                    <UserCheck className="h-3.5 w-3.5" />
                                                    <span>En recepción</span>
                                                </Button>
                                            )}
                                            {item.status === 'in_reception' && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    onClick={() => handleStatusChange(item.id, 'in_room')}
                                                >
                                                    <DoorOpen className="h-3.5 w-3.5" />
                                                    <span>Pasar a sala</span>
                                                </Button>
                                            )}
                                            {item.status === 'in_room' && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="secondary"
                                                    onClick={() => handleStatusChange(item.id, 'completed')}
                                                >
                                                    <Check className="h-3.5 w-3.5" />
                                                    <span>Finalizar</span>
                                                </Button>
                                            )}
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openEdit(item)}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                                <span>Editar</span>
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="text-destructive border-red-200 hover:bg-red-50"
                                                onClick={() => {
                                                    setCancelTarget(item);
                                                    setCancelReason('');
                                                }}
                                            >
                                                <XCircle className="h-3.5 w-3.5" />
                                                <span>Cancelar</span>
                                            </Button>
                                            {item.qr_token && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="secondary"
                                                    onClick={() => {
                                                        setCopiedQr(false);
                                                        setQrTarget(item);
                                                    }}
                                                >
                                                    <QrCode className="h-3.5 w-3.5" />
                                                    <span>Encuesta QR</span>
                                                </Button>
                                            )}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {activeView !== 'calendar' && <Pagination meta={pagination} />}
            </div>

            {/* Modal Crear / Editar Cita */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{editingId !== null ? 'Editar Cita' : 'Nueva Cita'}</DialogTitle>
                        <DialogDescription>
                            Completa los datos de la cita. Se validarán empalmes de sala, equipo y abogado.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="appt-title">Asunto</Label>
                            <Input
                                id="appt-title"
                                type="text"
                                required
                                value={data.title}
                                onChange={(e) => setData('title', e.target.value)}
                            />
                            {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="appt-client">Cliente</Label>
                                <Input
                                    id="appt-client"
                                    type="text"
                                    required
                                    list="agenda-clients"
                                    value={data.client_name}
                                    onChange={(e) => handleClientNameChange(e.target.value)}
                                />
                                <datalist id="agenda-clients">
                                    {clients.map((c) => (
                                        <option key={c.id} value={c.name} />
                                    ))}
                                </datalist>
                                {errors.client_name && (
                                    <p className="text-xs text-destructive">{errors.client_name}</p>
                                )}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="appt-phone">Teléfono (opcional)</Label>
                                <Input
                                    id="appt-phone"
                                    type="text"
                                    value={data.client_phone}
                                    onChange={(e) => setData('client_phone', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="appt-start">Inicio</Label>
                                <Input
                                    id="appt-start"
                                    type="datetime-local"
                                    required
                                    value={data.starts_at}
                                    onChange={(e) => setData('starts_at', e.target.value)}
                                />
                                {errors.starts_at && (
                                    <p className="text-xs text-destructive">{errors.starts_at}</p>
                                )}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="appt-end">Fin</Label>
                                <Input
                                    id="appt-end"
                                    type="datetime-local"
                                    required
                                    value={data.ends_at}
                                    onChange={(e) => setData('ends_at', e.target.value)}
                                />
                                {errors.ends_at && (
                                    <p className="text-xs text-destructive">{errors.ends_at}</p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="appt-room">Sala</Label>
                            <select
                                id="appt-room"
                                value={data.room_id}
                                onChange={(e) => setData('room_id', e.target.value)}
                                className={selectClassName}
                            >
                                <option value="">Sin sala asignada</option>
                                {rooms.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.name} (cap. {r.capacity})
                                    </option>
                                ))}
                            </select>
                            {errors.room_id && <p className="text-xs text-destructive">{errors.room_id}</p>}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="appt-team">Equipo</Label>
                                <select
                                    id="appt-team"
                                    value={data.team_id}
                                    onChange={(e) => setData('team_id', e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">Sin equipo</option>
                                    {teams.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.name}
                                        </option>
                                    ))}
                                </select>
                                {errors.team_id && <p className="text-xs text-destructive">{errors.team_id}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="appt-lawyer">Abogado</Label>
                                <select
                                    id="appt-lawyer"
                                    value={data.lawyer_id}
                                    onChange={(e) => setData('lawyer_id', e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">Sin abogado específico</option>
                                    {lawyers.map((l) => (
                                        <option key={l.id} value={l.id}>
                                            {l.name}
                                        </option>
                                    ))}
                                </select>
                                {errors.lawyer_id && (
                                    <p className="text-xs text-destructive">{errors.lawyer_id}</p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="appt-notes">Notas (opcional)</Label>
                            <Textarea
                                id="appt-notes"
                                rows={2}
                                value={data.notes}
                                onChange={(e) => setData('notes', e.target.value)}
                            />
                        </div>

                        {matchedModalClient && (
                            <div className="rounded-lg border border-gold-400/60 bg-gold-50 p-3 text-xs space-y-1">
                                <div className="flex items-center gap-2">
                                    <Badge variant={matchedModalClient.tier === 'vip' ? 'gold' : 'info'}>
                                        {matchedModalClient.tier === 'vip' && <Crown className="h-3 w-3" />}
                                        <span>Cliente {matchedModalClient.tier_label}</span>
                                    </Badge>
                                </div>
                                {matchedModalClient.preferences && (
                                    <p className="text-accent-foreground flex items-center gap-1 pt-0.5">
                                        <Sparkles className="h-3.5 w-3.5 text-gold-600 shrink-0" />
                                        <span>{matchedModalClient.preferences}</span>
                                    </p>
                                )}
                            </div>
                        )}

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={processing}>
                                Guardar Cita
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Cancelar Cita */}
            <Dialog open={!!cancelTarget} onOpenChange={(open) => !open && setCancelTarget(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Cancelar Cita</DialogTitle>
                        <DialogDescription>
                            Indica el motivo de cancelación para{' '}
                            <span className="font-semibold text-foreground">{cancelTarget?.title}</span>.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCancelSubmit} className="space-y-4">
                        <Textarea
                            rows={3}
                            required
                            minLength={5}
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Ej. Reprogramada por el cliente para la próxima semana"
                        />
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setCancelTarget(null)}>
                                Volver
                            </Button>
                            <Button type="submit" variant="destructive">
                                Confirmar cancelación
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Compartir Encuesta QR */}
            {qrTarget && qrTarget.qr_token && (() => {
                const surveyPath = `/encuesta/${qrTarget.qr_token}`;
                const surveyUrl =
                    typeof window !== 'undefined'
                        ? `${window.location.origin}${surveyPath}`
                        : surveyPath;

                const handleCopy = () => {
                    navigator.clipboard?.writeText(surveyUrl).then(() => {
                        setCopiedQr(true);
                    });
                };

                return (
                    <Dialog open={!!qrTarget} onOpenChange={(open) => !open && setQrTarget(null)}>
                        <DialogContent className="max-w-md text-center">
                            <DialogHeader className="text-center sm:text-center">
                                <DialogTitle>Compartir Encuesta QR</DialogTitle>
                                <DialogDescription>
                                    {qrTarget.title} · {qrTarget.client_name}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="flex justify-center p-4 bg-white rounded-xl border border-border">
                                <QRCodeSVG value={surveyUrl} size={208} level="M" includeMargin />
                            </div>

                            <Input
                                type="text"
                                readOnly
                                value={surveyUrl}
                                onClick={(e) => e.currentTarget.select()}
                                className="bg-secondary/60 font-mono text-xs text-muted-foreground"
                            />

                            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                                <Button type="button" size="sm" onClick={handleCopy}>
                                    {copiedQr ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                    <span>{copiedQr ? '¡Enlace copiado!' : 'Copiar enlace'}</span>
                                </Button>
                                <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>
                                    <Printer className="h-3.5 w-3.5" />
                                    <span>Imprimir</span>
                                </Button>
                                <Button asChild size="sm" variant="secondary">
                                    <a href={surveyPath} target="_blank" rel="noreferrer">
                                        <ExternalLink className="h-3.5 w-3.5" />
                                        <span>Abrir</span>
                                    </a>
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                );
            })()}
        </AppLayout>
    );
}
