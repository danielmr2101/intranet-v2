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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { Textarea } from '@/Components/ui/textarea';
import AppLayout from '@/Layouts/AppLayout';
import { cn } from '@/lib/utils';
import {
    CallStatus,
    IncomingCallItem,
    LawyerAvailabilityItem,
    PaginationMeta,
    ReceptionNoteItem,
} from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Crown,
    ExternalLink,
    LayoutGrid,
    List,
    MonitorPlay,
    PhoneCall,
    PhoneIncoming,
    Pin,
    Plus,
    Search,
    Shuffle,
    Sparkles,
    StickyNote,
    Trash2,
    Tv,
    Zap,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';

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

interface ClientQuickOption {
    id: number;
    name: string;
    company_name: string | null;
    phone: string | null;
    team_id: number | null;
    tier: string;
    tier_label: string;
    preferences: string | null;
}

interface Props {
    calls: IncomingCallItem[];
    pagination?: PaginationMeta;
    notes: ReceptionNoteItem[];
    availability: LawyerAvailabilityItem[];
    teams: TeamOption[];
    lawyers: LawyerOption[];
    clients?: ClientQuickOption[];
    canManage: boolean;
}

const CALL_VARIANTS: Record<CallStatus, 'warning' | 'info' | 'success'> = {
    pending: 'warning',
    attending: 'info',
    resolved: 'success',
};

const QUICK_SUBJECTS = [
    'Seguimiento de asunto',
    'Solicitud de cita',
    'Consulta / Cotización',
    'Recado urgente',
    'Entrega de documentos',
];

const selectClassName =
    'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function ReceptionIndex({
    calls,
    pagination,
    notes,
    availability,
    teams,
    lawyers,
    clients = [],
    canManage,
}: Props) {
    const [callModalOpen, setCallModalOpen] = useState(false);
    const [statusFilter, setStatusFilter] = useState<'all' | CallStatus>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState<'cards' | 'compact'>('cards');
    const [quickSubmitting, setQuickSubmitting] = useState(false);
    const quickNameRef = useRef<HTMLInputElement | null>(null);

    const quickForm = useForm({
        caller_name: '',
        caller_phone: '',
        subject: '',
        team_id: '',
        use_roulette: true,
    });

    const callForm = useForm({
        caller_name: '',
        caller_phone: '',
        company: '',
        subject: '',
        notes: '',
        team_id: '',
        assigned_to: '',
        use_roulette: true,
    });

    const noteForm = useForm({
        title: '',
        content: '',
        is_pinned: false,
    });

    // Atajo Alt + N para enfocar captura rápida
    useEffect(() => {
        if (!canManage) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.altKey && e.key.toLowerCase() === 'n') {
                e.preventDefault();
                quickNameRef.current?.focus();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [canManage]);

    // Contactos recientes + cartera de clientes para autocompletado
    const recentContacts = useMemo(() => {
        const seen = new Map<string, { name: string; phone: string; teamId: string }>();
        for (const cl of clients) {
            const key = cl.name.trim().toLowerCase();
            if (key && !seen.has(key)) {
                seen.set(key, {
                    name: cl.name,
                    phone: cl.phone ?? '',
                    teamId: cl.team_id ? String(cl.team_id) : '',
                });
            }
        }
        for (const c of calls) {
            const key = c.caller_name.trim().toLowerCase();
            if (key && !seen.has(key)) {
                seen.set(key, { name: c.caller_name, phone: c.caller_phone ?? '', teamId: '' });
            }
        }
        return Array.from(seen.values());
    }, [clients, calls]);

    const matchedQuickClient = useMemo(() => {
        const q = quickForm.data.caller_name.trim().toLowerCase();
        if (!q) return null;
        return clients.find((c) => c.name.trim().toLowerCase() === q) ?? null;
    }, [clients, quickForm.data.caller_name]);

    const handleQuickNameChange = (value: string) => {
        const match = recentContacts.find((c) => c.name.toLowerCase() === value.trim().toLowerCase());
        quickForm.setData((prev) => ({
            ...prev,
            caller_name: value,
            caller_phone: !prev.caller_phone && match?.phone ? match.phone : prev.caller_phone,
            team_id: !prev.team_id && match?.teamId ? match.teamId : prev.team_id,
        }));
    };

    const handleQuickSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (quickSubmitting) return;
        setQuickSubmitting(true);

        router.post(
            '/recepcion/llamadas',
            {
                caller_name: quickForm.data.caller_name,
                caller_phone: quickForm.data.caller_phone || null,
                company: null,
                subject: quickForm.data.subject,
                notes: null,
                team_id: quickForm.data.team_id ? Number(quickForm.data.team_id) : null,
                assigned_to: null,
                use_roulette: quickForm.data.use_roulette,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    quickForm.reset('caller_name', 'caller_phone', 'subject');
                    window.setTimeout(() => quickNameRef.current?.focus(), 40);
                },
                onFinish: () => setQuickSubmitting(false),
            }
        );
    };

    const submitFullCall = (keepOpen: boolean) => {
        router.post(
            '/recepcion/llamadas',
            {
                caller_name: callForm.data.caller_name,
                caller_phone: callForm.data.caller_phone || null,
                company: callForm.data.company || null,
                subject: callForm.data.subject,
                notes: callForm.data.notes || null,
                team_id: callForm.data.team_id ? Number(callForm.data.team_id) : null,
                assigned_to:
                    callForm.data.use_roulette || !callForm.data.assigned_to
                        ? null
                        : Number(callForm.data.assigned_to),
                use_roulette: callForm.data.use_roulette,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    callForm.reset();
                    if (!keepOpen) {
                        setCallModalOpen(false);
                    }
                },
            }
        );
    };

    const handleCallSubmit = (e: FormEvent) => {
        e.preventDefault();
        submitFullCall(false);
    };

    const handleNoteSubmit = (e: FormEvent) => {
        e.preventDefault();
        noteForm.post('/recepcion/notas', {
            preserveScroll: true,
            onSuccess: () => noteForm.reset(),
        });
    };

    const updateStatus = (callId: number, status: CallStatus) => {
        router.post(`/recepcion/llamadas/${callId}/estado`, { status }, { preserveScroll: true });
    };

    const statusCounts = useMemo(() => {
        return {
            all: calls.length,
            pending: calls.filter((c) => c.status === 'pending').length,
            attending: calls.filter((c) => c.status === 'attending').length,
            resolved: calls.filter((c) => c.status === 'resolved').length,
        };
    }, [calls]);

    const filteredCalls = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return calls.filter((c) => {
            const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
            const matchesQuery =
                q === '' ||
                c.caller_name.toLowerCase().includes(q) ||
                c.subject.toLowerCase().includes(q) ||
                (c.caller_phone?.toLowerCase().includes(q) ?? false) ||
                (c.company?.toLowerCase().includes(q) ?? false) ||
                (c.assignee?.name.toLowerCase().includes(q) ?? false);
            return matchesStatus && matchesQuery;
        });
    }, [calls, statusFilter, searchQuery]);

    return (
        <AppLayout title="Recepción">
            <Head title="Recepción" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Recepción y Ruleta</h2>
                        <p className="text-sm text-muted-foreground">
                            Captura rápida de llamadas entrantes, asignación Round-Robin ponderada y notas operativas.
                        </p>
                    </div>
                    {canManage && (
                        <div className="flex flex-wrap items-center gap-2">
                            <Button asChild variant="outline" size="sm">
                                <Link href="/kiosco/publicidad">
                                    <MonitorPlay className="h-4 w-4" />
                                    <span>Publicidad Kiosco</span>
                                </Link>
                            </Button>
                            <Button asChild variant="secondary" size="sm">
                                <a href="/pantalla-sala" target="_blank" rel="noreferrer">
                                    <Tv className="h-4 w-4" />
                                    <span>Pantalla Sala</span>
                                    <ExternalLink className="h-3 w-3" />
                                </a>
                            </Button>
                            <Button type="button" variant="outline" onClick={() => setCallModalOpen(true)}>
                                <Plus className="h-4 w-4" />
                                <span>Registro Completo</span>
                            </Button>
                        </div>
                    )}
                </div>

                {/* Barra de Captura Rápida (Modo Ráfaga) */}
                {canManage && (
                    <Card className="border-navy-800/20 bg-gradient-to-r from-card to-navy-50/40">
                        <CardContent className="p-4 sm:p-5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span className="h-6 w-6 rounded-md bg-gold-500 text-navy-950 flex items-center justify-center">
                                        <Zap className="h-3.5 w-3.5" />
                                    </span>
                                    <span className="text-xs font-bold uppercase tracking-wider text-navy-900">
                                        Captura Rápida de Llamadas
                                    </span>
                                    <Badge variant="gold" className="text-[10px] py-0">
                                        <Shuffle className="h-2.5 w-2.5" />
                                        Ruleta activa
                                    </Badge>
                                </div>
                                <span className="text-[11px] text-muted-foreground hidden sm:inline">
                                    Atajo: <kbd className="px-1.5 py-0.5 rounded bg-secondary border border-border font-mono text-[10px]">Alt + N</kbd> · Presiona <kbd className="px-1.5 py-0.5 rounded bg-secondary border border-border font-mono text-[10px]">Enter</kbd> para guardar
                                </span>
                            </div>

                            <form onSubmit={handleQuickSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                                <div className="md:col-span-3">
                                    <Input
                                        ref={quickNameRef}
                                        type="text"
                                        required
                                        list="recent-callers"
                                        value={quickForm.data.caller_name}
                                        onChange={(e) => handleQuickNameChange(e.target.value)}
                                        placeholder="Nombre quien llama *"
                                        aria-label="Nombre quien llama"
                                    />
                                    <datalist id="recent-callers">
                                        {recentContacts.map((c) => (
                                            <option key={c.name} value={c.name} />
                                        ))}
                                    </datalist>
                                </div>
                                <div className="md:col-span-2">
                                    <Input
                                        type="text"
                                        value={quickForm.data.caller_phone}
                                        onChange={(e) => quickForm.setData('caller_phone', e.target.value)}
                                        placeholder="Teléfono (opcional)"
                                        aria-label="Teléfono"
                                    />
                                </div>
                                <div className="md:col-span-3">
                                    <Input
                                        type="text"
                                        required
                                        value={quickForm.data.subject}
                                        onChange={(e) => quickForm.setData('subject', e.target.value)}
                                        placeholder="Asunto de la llamada *"
                                        aria-label="Asunto"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <select
                                        value={quickForm.data.team_id}
                                        onChange={(e) => quickForm.setData('team_id', e.target.value)}
                                        className={selectClassName}
                                        aria-label="Equipo"
                                    >
                                        <option value="">Cualquier equipo</option>
                                        {teams.map((t) => (
                                            <option key={t.id} value={t.id}>
                                                {t.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="md:col-span-2">
                                    <Button type="submit" disabled={quickSubmitting} className="w-full">
                                        <Zap className="h-4 w-4 text-gold-400" />
                                        <span>{quickSubmitting ? 'Guardando...' : 'Registrar'}</span>
                                    </Button>
                                </div>
                            </form>

                            {/* Alerta VIP / Preferencias al detectar cliente de cartera */}
                            {matchedQuickClient && (
                                <div className="rounded-lg border border-gold-400/60 bg-gold-50 px-3 py-2 flex flex-wrap items-center gap-2 text-xs">
                                    <Badge variant={matchedQuickClient.tier === 'vip' ? 'gold' : 'info'}>
                                        {matchedQuickClient.tier === 'vip' && <Crown className="h-3 w-3" />}
                                        <span>Cliente {matchedQuickClient.tier_label}</span>
                                    </Badge>
                                    {matchedQuickClient.preferences && (
                                        <span className="text-accent-foreground flex items-center gap-1">
                                            <Sparkles className="h-3.5 w-3.5 text-gold-600 shrink-0" />
                                            <span>{matchedQuickClient.preferences}</span>
                                        </span>
                                    )}
                                </div>
                            )}

                            {/* Chips de asuntos frecuentes */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                <span className="text-[11px] text-muted-foreground mr-1">Asuntos rápidos:</span>
                                {QUICK_SUBJECTS.map((subj) => (
                                    <button
                                        key={subj}
                                        type="button"
                                        onClick={() => {
                                            quickForm.setData('subject', subj);
                                            if (!quickForm.data.caller_name) {
                                                quickNameRef.current?.focus();
                                            }
                                        }}
                                        className={cn(
                                            'px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer',
                                            quickForm.data.subject === subj
                                                ? 'bg-navy-900 text-white border-navy-900'
                                                : 'bg-card text-muted-foreground border-border hover:text-foreground hover:bg-secondary/60'
                                        )}
                                    >
                                        {subj}
                                    </button>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    {/* Left 2 cols: Incoming Calls */}
                    <div className="lg:col-span-2 space-y-4">
                        {/* Filtros rápidos + buscador + toggle vista */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {(
                                    [
                                        { key: 'all', label: 'Todas', count: statusCounts.all },
                                        { key: 'pending', label: 'Pendientes', count: statusCounts.pending },
                                        { key: 'attending', label: 'En atención', count: statusCounts.attending },
                                        { key: 'resolved', label: 'Resueltas', count: statusCounts.resolved },
                                    ] as const
                                ).map((tab) => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => setStatusFilter(tab.key)}
                                        className={cn(
                                            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer',
                                            statusFilter === tab.key
                                                ? 'bg-navy-900 text-white border-navy-900'
                                                : 'bg-card text-muted-foreground border-border hover:text-foreground'
                                        )}
                                    >
                                        <span>{tab.label}</span>
                                        <span
                                            className={cn(
                                                'px-1.5 py-0 rounded-full text-[10px] tabular-nums',
                                                statusFilter === tab.key
                                                    ? 'bg-navy-700 text-gold-300'
                                                    : 'bg-secondary text-foreground'
                                            )}
                                        >
                                            {tab.count}
                                        </span>
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-2">
                                <div className="relative flex-1 sm:w-48">
                                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                    <Input
                                        type="search"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Filtrar llamadas..."
                                        className="pl-8 h-8 text-xs"
                                    />
                                </div>
                                <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('cards')}
                                        title="Vista tarjetas"
                                        className={cn(
                                            'p-1.5 rounded-md cursor-pointer transition-colors',
                                            viewMode === 'cards'
                                                ? 'bg-navy-900 text-white'
                                                : 'text-muted-foreground hover:text-foreground'
                                        )}
                                    >
                                        <LayoutGrid className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('compact')}
                                        title="Vista compacta"
                                        className={cn(
                                            'p-1.5 rounded-md cursor-pointer transition-colors',
                                            viewMode === 'compact'
                                                ? 'bg-navy-900 text-white'
                                                : 'text-muted-foreground hover:text-foreground'
                                        )}
                                    >
                                        <List className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {filteredCalls.length === 0 ? (
                            <Card>
                                <CardContent className="p-10 text-center space-y-3">
                                    <div className="mx-auto h-11 w-11 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                                        <PhoneIncoming className="h-5 w-5" />
                                    </div>
                                    <p className="text-sm font-semibold text-foreground">
                                        No hay llamadas que coincidan con el filtro
                                    </p>
                                </CardContent>
                            </Card>
                        ) : viewMode === 'compact' ? (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Contacto</TableHead>
                                        <TableHead>Asunto</TableHead>
                                        <TableHead>Asignado</TableHead>
                                        <TableHead>Estado</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredCalls.map((call) => (
                                        <TableRow key={call.id}>
                                            <TableCell>
                                                <p className="font-semibold text-foreground">{call.caller_name}</p>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {call.caller_phone || call.company || call.created_at || '—'}
                                                </p>
                                            </TableCell>
                                            <TableCell className="text-xs max-w-[180px] truncate" title={call.subject}>
                                                {call.subject}
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                {call.assignee ? call.assignee.name : 'Sin asignar'}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={CALL_VARIANTS[call.status]}>{call.status_label}</Badge>
                                            </TableCell>
                                            <TableCell className="text-right whitespace-nowrap space-x-1">
                                                {canManage && !call.assignee && (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="gold"
                                                        className="h-7 px-2 text-[11px]"
                                                        onClick={() =>
                                                            router.post(
                                                                `/recepcion/llamadas/${call.id}/ruleta`,
                                                                {},
                                                                { preserveScroll: true }
                                                            )
                                                        }
                                                    >
                                                        Ruleta
                                                    </Button>
                                                )}
                                                {call.can_update_status && call.status === 'pending' && (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-7 px-2 text-[11px]"
                                                        onClick={() => updateStatus(call.id, 'attending')}
                                                    >
                                                        Atender
                                                    </Button>
                                                )}
                                                {call.can_update_status && call.status !== 'resolved' && (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        className="h-7 px-2 text-[11px]"
                                                        onClick={() => updateStatus(call.id, 'resolved')}
                                                    >
                                                        Resolver
                                                    </Button>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        ) : (
                            <div className="space-y-3">
                                {filteredCalls.map((call) => (
                                    <Card key={call.id}>
                                        <CardContent className="p-5 space-y-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Badge variant={CALL_VARIANTS[call.status]}>
                                                        {call.status_label}
                                                    </Badge>
                                                    {call.assigned_via_roulette && (
                                                        <Badge variant="gold">
                                                            <Shuffle className="h-3 w-3" />
                                                            Ruleta
                                                        </Badge>
                                                    )}
                                                    {call.team && (
                                                        <span
                                                            className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-white"
                                                            style={{ backgroundColor: call.team.color }}
                                                        >
                                                            {call.team.name}
                                                        </span>
                                                    )}
                                                </div>
                                                {call.created_at && (
                                                    <span className="text-xs text-muted-foreground tabular-nums">
                                                        {call.created_at}
                                                    </span>
                                                )}
                                            </div>

                                            <div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h4 className="font-bold text-foreground">
                                                        {call.caller_name}
                                                        {call.company ? ` · ${call.company}` : ''}
                                                    </h4>
                                                    {call.client_profile && (
                                                        <Badge
                                                            variant={
                                                                call.client_profile.tier === 'vip' ? 'gold' : 'info'
                                                            }
                                                            className="text-[10px] py-0"
                                                        >
                                                            {call.client_profile.tier === 'vip' && (
                                                                <Crown className="h-2.5 w-2.5" />
                                                            )}
                                                            <span>{call.client_profile.tier_label}</span>
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-sm text-foreground/90 mt-0.5">{call.subject}</p>
                                                {call.client_profile?.preferences && (
                                                    <p className="text-xs text-accent-foreground bg-gold-50 border border-gold-400/40 rounded-md px-2 py-1 mt-1.5 inline-flex items-center gap-1">
                                                        <Sparkles className="h-3 w-3 text-gold-600 shrink-0" />
                                                        <span>{call.client_profile.preferences}</span>
                                                    </p>
                                                )}
                                                {call.caller_phone && (
                                                    <p className="text-xs text-muted-foreground mt-1">
                                                        Tel: {call.caller_phone}
                                                    </p>
                                                )}
                                                {call.notes && (
                                                    <p className="text-xs text-muted-foreground mt-1">{call.notes}</p>
                                                )}
                                            </div>

                                            <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
                                                <span className="text-xs text-muted-foreground">
                                                    Asignado a:{' '}
                                                    <strong className="text-foreground">
                                                        {call.assignee ? call.assignee.name : 'Sin asignar'}
                                                    </strong>
                                                </span>

                                                <div className="flex flex-wrap items-center gap-2">
                                                    {canManage && !call.assignee && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="gold"
                                                            onClick={() =>
                                                                router.post(
                                                                    `/recepcion/llamadas/${call.id}/ruleta`,
                                                                    {},
                                                                    { preserveScroll: true }
                                                                )
                                                            }
                                                        >
                                                            <Shuffle className="h-3.5 w-3.5" />
                                                            <span>Girar ruleta</span>
                                                        </Button>
                                                    )}

                                                    {call.can_update_status && call.status === 'pending' && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => updateStatus(call.id, 'attending')}
                                                        >
                                                            <PhoneCall className="h-3.5 w-3.5" />
                                                            <span>Atender</span>
                                                        </Button>
                                                    )}
                                                    {call.can_update_status && call.status !== 'resolved' && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            onClick={() => updateStatus(call.id, 'resolved')}
                                                        >
                                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                                            <span>Resolver</span>
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}

                        <Pagination meta={pagination} />
                    </div>

                    {/* Right col: Availability + Notes */}
                    <div className="space-y-6">
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Disponibilidad (Ruleta)
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {availability.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex items-center justify-between gap-2 text-sm py-2 border-b border-border last:border-0"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-medium text-foreground truncate">{item.name}</p>
                                            <p className="text-xs text-muted-foreground tabular-nums">
                                                Carga activa: {item.active_load}
                                            </p>
                                        </div>
                                        <Badge variant={item.available ? 'success' : 'destructive'}>
                                            {item.available ? 'Disponible' : 'En cita'}
                                        </Badge>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                    <StickyNote className="h-3.5 w-3.5" />
                                    Notas de Recepción
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {canManage && (
                                    <form onSubmit={handleNoteSubmit} className="space-y-2.5">
                                        <Input
                                            type="text"
                                            required
                                            placeholder="Título de la nota"
                                            value={noteForm.data.title}
                                            onChange={(e) => noteForm.setData('title', e.target.value)}
                                        />
                                        <Textarea
                                            rows={2}
                                            required
                                            placeholder="Mensaje o recordatorio..."
                                            value={noteForm.data.content}
                                            onChange={(e) => noteForm.setData('content', e.target.value)}
                                        />
                                        <div className="flex items-center justify-between">
                                            <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={noteForm.data.is_pinned}
                                                    onChange={(e) =>
                                                        noteForm.setData('is_pinned', e.target.checked)
                                                    }
                                                    className="h-3.5 w-3.5 rounded border-input text-navy-900"
                                                />
                                                Fijar arriba
                                            </label>
                                            <Button type="submit" size="sm" disabled={noteForm.processing}>
                                                Agregar nota
                                            </Button>
                                        </div>
                                    </form>
                                )}

                                <div className="space-y-2.5">
                                    {notes.length === 0 ? (
                                        <p className="text-xs text-muted-foreground">Sin notas registradas.</p>
                                    ) : (
                                        notes.map((note) => (
                                            <div
                                                key={note.id}
                                                className={cn(
                                                    'rounded-lg border p-3 text-xs space-y-1',
                                                    note.is_pinned
                                                        ? 'border-gold-400/50 bg-gold-50'
                                                        : 'border-border bg-secondary/40'
                                                )}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <p className="font-bold text-foreground flex items-center gap-1">
                                                        {note.is_pinned && (
                                                            <Pin className="h-3 w-3 text-gold-600 shrink-0" />
                                                        )}
                                                        {note.title}
                                                    </p>
                                                    {canManage && (
                                                        <div className="flex items-center gap-2 shrink-0">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    router.post(
                                                                        `/recepcion/notas/${note.id}/fijar`,
                                                                        {},
                                                                        { preserveScroll: true }
                                                                    )
                                                                }
                                                                className="text-[11px] font-medium text-navy-800 hover:underline cursor-pointer"
                                                            >
                                                                {note.is_pinned ? 'Desfijar' : 'Fijar'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    router.delete(`/recepcion/notas/${note.id}`, {
                                                                        preserveScroll: true,
                                                                    })
                                                                }
                                                                className="text-[11px] font-medium text-destructive hover:underline cursor-pointer inline-flex items-center gap-0.5"
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                                Eliminar
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                                <p className="text-muted-foreground">{note.content}</p>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Modal Registro Completo */}
            <Dialog open={callModalOpen} onOpenChange={setCallModalOpen}>
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Registrar Llamada Entrante</DialogTitle>
                        <DialogDescription>
                            Captura los datos completos del contacto y asígnalo manualmente o con la ruleta.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCallSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="call-name">Nombre quien llama</Label>
                                <Input
                                    id="call-name"
                                    type="text"
                                    required
                                    value={callForm.data.caller_name}
                                    onChange={(e) => callForm.setData('caller_name', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="call-phone">Teléfono</Label>
                                <Input
                                    id="call-phone"
                                    type="text"
                                    value={callForm.data.caller_phone}
                                    onChange={(e) => callForm.setData('caller_phone', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="call-company">Empresa / Procedencia (opcional)</Label>
                            <Input
                                id="call-company"
                                type="text"
                                value={callForm.data.company}
                                onChange={(e) => callForm.setData('company', e.target.value)}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="call-subject">Asunto</Label>
                            <Input
                                id="call-subject"
                                type="text"
                                required
                                value={callForm.data.subject}
                                onChange={(e) => callForm.setData('subject', e.target.value)}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="call-notes">Notas (opcional)</Label>
                            <Textarea
                                id="call-notes"
                                rows={2}
                                value={callForm.data.notes}
                                onChange={(e) => callForm.setData('notes', e.target.value)}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="call-team">Equipo (opcional)</Label>
                            <select
                                id="call-team"
                                value={callForm.data.team_id}
                                onChange={(e) => callForm.setData('team_id', e.target.value)}
                                className={selectClassName}
                            >
                                <option value="">Cualquier equipo</option>
                                {teams.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <label className="flex items-center gap-2 text-sm font-medium text-foreground cursor-pointer">
                            <input
                                type="checkbox"
                                checked={callForm.data.use_roulette}
                                onChange={(e) => callForm.setData('use_roulette', e.target.checked)}
                                className="h-4 w-4 rounded border-input text-navy-900"
                            />
                            Asignar automáticamente con Ruleta inteligente
                        </label>

                        {!callForm.data.use_roulette && (
                            <div className="space-y-1.5">
                                <Label htmlFor="call-lawyer">Asignar manualmente a</Label>
                                <select
                                    id="call-lawyer"
                                    value={callForm.data.assigned_to}
                                    onChange={(e) => callForm.setData('assigned_to', e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">Sin asignar</option>
                                    {lawyers.map((l) => (
                                        <option key={l.id} value={l.id}>
                                            {l.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setCallModalOpen(false)}>
                                Cancelar
                            </Button>
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => {
                                    if (callForm.data.caller_name && callForm.data.subject) {
                                        submitFullCall(true);
                                    }
                                }}
                            >
                                Guardar y nueva
                            </Button>
                            <Button type="submit">Guardar Llamada</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
