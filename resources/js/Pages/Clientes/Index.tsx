import ConfirmModal from '@/Components/ConfirmModal';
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
import { SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Building2,
    Cake,
    CalendarDays,
    CheckCircle2,
    Contact,
    Crown,
    History,
    Mail,
    Pencil,
    Phone,
    PhoneIncoming,
    Plus,
    Search,
    Sparkles,
    Trash2,
    User,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

interface TeamOption {
    id: number;
    name: string;
    color: string;
}

interface UserOption {
    id: number;
    name: string;
    team_id: number | null;
}

interface ClientItem {
    id: number;
    name: string;
    type: string;
    type_label: string;
    tier: string;
    tier_label: string;
    company_name: string | null;
    email: string | null;
    phone: string | null;
    team_id: number | null;
    team: TeamOption | null;
    responsible_id: number | null;
    responsible_name: string | null;
    special_date: string | null;
    special_date_label: string | null;
    congratulated_this_year: boolean;
    preferences: string | null;
    notes: string | null;
    is_active: boolean;
    can_manage: boolean;
    can_delete: boolean;
}

interface CelebrationItem {
    id: number;
    name: string;
    company_name: string | null;
    tier: string;
    tier_label: string;
    email: string | null;
    phone: string | null;
    special_date: string | null;
    special_date_label: string;
    days_until: number;
    congratulated_this_year: boolean;
    preferences: string | null;
}

interface Props {
    clients: ClientItem[];
    upcomingCelebrations: CelebrationItem[];
    teams: TeamOption[];
    users: UserOption[];
    options: {
        types: { value: string; label: string }[];
        tiers: { value: string; label: string }[];
    };
}

const TIER_VARIANTS: Record<string, 'gold' | 'info' | 'success' | 'secondary'> = {
    vip: 'gold',
    corporate: 'info',
    frequent: 'success',
    standard: 'secondary',
};

const selectClassName =
    'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function ClientsIndex({
    clients,
    upcomingCelebrations,
    teams,
    users,
    options,
}: Props) {
    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;

    const [search, setSearch] = useState('');
    const [tierFilter, setTierFilter] = useState('all');
    const [teamFilter, setTeamFilter] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingClient, setEditingClient] = useState<ClientItem | null>(null);
    const [pendingDelete, setPendingDelete] = useState<ClientItem | null>(null);
    const [historyClient, setHistoryClient] = useState<ClientItem | null>(null);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyData, setHistoryData] = useState<{
        appointments: {
            id: number;
            title: string;
            starts_label: string | null;
            status_label: string;
            room: string | null;
            lawyer: string | null;
        }[];
        calls: {
            id: number;
            subject: string;
            status_label: string;
            assignee: string | null;
            created_at: string | null;
        }[];
    }>({ appointments: [], calls: [] });

    const openHistory = async (client: ClientItem) => {
        setHistoryClient(client);
        setHistoryLoading(true);
        try {
            const res = await fetch(`/clientes/${client.id}/historial`, {
                headers: { Accept: 'application/json' },
            });
            if (res.ok) {
                const json = await res.json();
                setHistoryData({
                    appointments: json.appointments ?? [],
                    calls: json.calls ?? [],
                });
            }
        } finally {
            setHistoryLoading(false);
        }
    };

    const form = useForm({
        name: '',
        type: 'individual',
        tier: 'standard',
        company_name: '',
        email: '',
        phone: '',
        team_id: '',
        responsible_id: '',
        special_date: '',
        special_date_label: 'Cumpleaños',
        preferences: '',
        notes: '',
        is_active: true,
    });

    const filteredClients = useMemo(() => {
        const q = search.trim().toLowerCase();
        return clients.filter((c) => {
            const matchesSearch =
                q === '' ||
                c.name.toLowerCase().includes(q) ||
                (c.company_name?.toLowerCase().includes(q) ?? false) ||
                (c.email?.toLowerCase().includes(q) ?? false) ||
                (c.phone?.toLowerCase().includes(q) ?? false) ||
                (c.preferences?.toLowerCase().includes(q) ?? false);
            const matchesTier = tierFilter === 'all' || c.tier === tierFilter;
            const matchesTeam = teamFilter === '' || String(c.team_id ?? '') === teamFilter;
            return matchesSearch && matchesTier && matchesTeam;
        });
    }, [clients, search, tierFilter, teamFilter]);

    const openCreate = () => {
        setEditingClient(null);
        form.reset();
        form.setData('special_date_label', 'Cumpleaños');
        setModalOpen(true);
    };

    const openEdit = (client: ClientItem) => {
        setEditingClient(client);
        form.setData({
            name: client.name,
            type: client.type,
            tier: client.tier,
            company_name: client.company_name ?? '',
            email: client.email ?? '',
            phone: client.phone ?? '',
            team_id: client.team_id ? String(client.team_id) : '',
            responsible_id: client.responsible_id ? String(client.responsible_id) : '',
            special_date: client.special_date ?? '',
            special_date_label: client.special_date_label ?? 'Cumpleaños',
            preferences: client.preferences ?? '',
            notes: client.notes ?? '',
            is_active: client.is_active,
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        const payload = {
            ...form.data,
            company_name: form.data.company_name || null,
            email: form.data.email || null,
            phone: form.data.phone || null,
            team_id: form.data.team_id ? Number(form.data.team_id) : null,
            responsible_id: form.data.responsible_id ? Number(form.data.responsible_id) : null,
            special_date: form.data.special_date || null,
            special_date_label: form.data.special_date ? form.data.special_date_label || 'Cumpleaños' : null,
            preferences: form.data.preferences || null,
            notes: form.data.notes || null,
        };

        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                setEditingClient(null);
            },
        };

        if (editingClient) {
            router.put(`/clientes/${editingClient.id}`, payload, opts);
        } else {
            router.post('/clientes', payload, opts);
        }
    };

    return (
        <AppLayout title="Cartera de Clientes">
            <Head title="Cartera de Clientes" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Cartera de Clientes</h2>
                        <p className="text-sm text-muted-foreground">
                            Seguimiento de clientes VIP, preferencias de trato especial y recordatorios de felicitación.
                        </p>
                    </div>
                    <Button type="button" onClick={openCreate} className="shrink-0">
                        <Plus className="h-4 w-4" />
                        <span>Nuevo Cliente</span>
                    </Button>
                </div>

                {/* Próximas Felicitaciones */}
                {upcomingCelebrations.length > 0 && (
                    <Card className="border-gold-400/60 bg-gradient-to-r from-gold-50 via-card to-gold-50/40">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-accent-foreground flex items-center gap-2">
                                <Cake className="h-4 w-4 text-gold-600" />
                                Próximas Felicitaciones (15 días)
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {upcomingCelebrations.map((c) => (
                                <div
                                    key={c.id}
                                    className="rounded-xl border border-gold-400/40 bg-card p-3.5 flex flex-col justify-between gap-2.5 shadow-xs"
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <Badge variant={c.days_until === 0 ? 'gold' : 'info'}>
                                                {c.days_until === 0
                                                    ? '¡Hoy!'
                                                    : `En ${c.days_until} día${c.days_until === 1 ? '' : 's'}`}
                                            </Badge>
                                            <span className="text-[11px] font-medium text-muted-foreground">
                                                {c.special_date_label}
                                            </span>
                                        </div>
                                        <p className="font-bold text-sm text-foreground">{c.name}</p>
                                        {c.preferences && (
                                            <p className="text-xs text-accent-foreground bg-gold-50 rounded-md px-2 py-1">
                                                {c.preferences}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-border">
                                        <span className="text-[11px] text-muted-foreground truncate">
                                            {c.phone || c.email || 'Sin contacto'}
                                        </span>
                                        {c.congratulated_this_year ? (
                                            <Badge variant="success" className="text-[10px]">
                                                <CheckCircle2 className="h-3 w-3" />
                                                Felicitado
                                            </Badge>
                                        ) : (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="gold"
                                                className="h-7 px-2.5 text-[11px]"
                                                onClick={() =>
                                                    router.post(
                                                        `/clientes/${c.id}/felicitar`,
                                                        {},
                                                        { preserveScroll: true }
                                                    )
                                                }
                                            >
                                                Marcar felicitado
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}

                {/* Filtros */}
                <Card>
                    <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {[
                                { value: 'all', label: `Todos (${clients.length})` },
                                ...options.tiers.map((t) => ({
                                    value: t.value,
                                    label: `${t.label} (${clients.filter((c) => c.tier === t.value).length})`,
                                })),
                            ].map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => setTierFilter(item.value)}
                                    className={cn(
                                        'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer',
                                        tierFilter === item.value
                                            ? 'bg-navy-900 text-white border-navy-900'
                                            : 'bg-card text-muted-foreground border-border hover:text-foreground'
                                    )}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative sm:w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Buscar cliente o preferencia..."
                                    className="pl-9"
                                />
                            </div>
                            <select
                                value={teamFilter}
                                onChange={(e) => setTeamFilter(e.target.value)}
                                className={cn(selectClassName, 'sm:w-48')}
                            >
                                <option value="">Todos los equipos</option>
                                {teams.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </CardContent>
                </Card>

                {/* Grid de Clientes */}
                {filteredClients.length === 0 ? (
                    <Card>
                        <CardContent className="p-10 text-center space-y-3">
                            <Contact className="h-9 w-9 mx-auto text-muted-foreground/60" />
                            <p className="text-sm font-semibold text-foreground">
                                No hay clientes que coincidan con la búsqueda
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {filteredClients.map((client) => (
                            <Card
                                key={client.id}
                                className={cn(
                                    'flex flex-col justify-between',
                                    client.tier === 'vip' && 'border-gold-400/60'
                                )}
                            >
                                <CardContent className="p-5 flex flex-col justify-between gap-4 h-full">
                                    <div className="space-y-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div
                                                    className={cn(
                                                        'h-9 w-9 rounded-lg flex items-center justify-center shrink-0',
                                                        client.tier === 'vip'
                                                            ? 'bg-gold-500 text-navy-950'
                                                            : 'bg-navy-50 text-navy-900 border border-navy-100'
                                                    )}
                                                >
                                                    {client.tier === 'vip' ? (
                                                        <Crown className="h-4 w-4" />
                                                    ) : client.type === 'company' ? (
                                                        <Building2 className="h-4 w-4" />
                                                    ) : (
                                                        <User className="h-4 w-4" />
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <h3 className="font-bold text-foreground truncate">{client.name}</h3>
                                                    {client.company_name && (
                                                        <p className="text-xs text-muted-foreground truncate">
                                                            {client.company_name}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <Badge variant={TIER_VARIANTS[client.tier] ?? 'secondary'}>
                                                {client.tier_label}
                                            </Badge>
                                        </div>

                                        <div className="space-y-1 text-xs text-muted-foreground">
                                            {client.phone && (
                                                <p className="flex items-center gap-1.5">
                                                    <Phone className="h-3.5 w-3.5 shrink-0" />
                                                    <span>{client.phone}</span>
                                                </p>
                                            )}
                                            {client.email && (
                                                <p className="flex items-center gap-1.5 truncate">
                                                    <Mail className="h-3.5 w-3.5 shrink-0" />
                                                    <span className="truncate">{client.email}</span>
                                                </p>
                                            )}
                                            {client.special_date && (
                                                <p className="flex items-center gap-1.5 text-foreground/80">
                                                    <Cake className="h-3.5 w-3.5 text-gold-600 shrink-0" />
                                                    <span>
                                                        {client.special_date_label ?? 'Fecha especial'}:{' '}
                                                        {client.special_date}
                                                    </span>
                                                </p>
                                            )}
                                        </div>

                                        {client.preferences && (
                                            <div className="rounded-lg bg-gold-50/80 border border-gold-400/30 p-2.5 text-xs text-accent-foreground space-y-1">
                                                <p className="font-semibold flex items-center gap-1 text-[11px] uppercase tracking-wider">
                                                    <Sparkles className="h-3 w-3 text-gold-600" />
                                                    Trato especial / Preferencias
                                                </p>
                                                <p className="leading-relaxed">{client.preferences}</p>
                                            </div>
                                        )}

                                        <div className="flex flex-wrap items-center gap-2 pt-1">
                                            {client.team && (
                                                <span
                                                    className="px-2 py-0.5 rounded-full text-[11px] font-semibold text-white"
                                                    style={{ backgroundColor: client.team.color }}
                                                >
                                                    {client.team.name}
                                                </span>
                                            )}
                                            {client.responsible_name && (
                                                <span className="text-[11px] text-muted-foreground">
                                                    Resp: {client.responsible_name}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="pt-3 border-t border-border flex flex-wrap items-center justify-end gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => void openHistory(client)}
                                        >
                                            <History className="h-3.5 w-3.5" />
                                            <span>Historial</span>
                                        </Button>
                                        {client.can_manage &&
                                            client.special_date &&
                                            !client.congratulated_this_year && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="gold"
                                                    onClick={() =>
                                                        router.post(
                                                            `/clientes/${client.id}/felicitar`,
                                                            {},
                                                            { preserveScroll: true }
                                                        )
                                                    }
                                                >
                                                    <Cake className="h-3.5 w-3.5" />
                                                    <span>Felicitar</span>
                                                </Button>
                                            )}
                                        {client.can_manage && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openEdit(client)}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                                <span>Editar</span>
                                            </Button>
                                        )}
                                        {client.can_delete && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                className="text-destructive hover:bg-red-50"
                                                onClick={() => setPendingDelete(client)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal Crear / Editar Cliente */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{editingClient ? 'Editar Cliente' : 'Nuevo Cliente'}</DialogTitle>
                        <DialogDescription>
                            Registra datos de contacto, nivel VIP, fechas especiales y preferencias de atención.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="cli-name">Nombre o Razón Social *</Label>
                            <Input
                                id="cli-name"
                                type="text"
                                required
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                            />
                            {pageErrors.name && <p className="text-xs text-destructive">{pageErrors.name}</p>}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="cli-type">Tipo</Label>
                                <select
                                    id="cli-type"
                                    value={form.data.type}
                                    onChange={(e) => form.setData('type', e.target.value)}
                                    className={selectClassName}
                                >
                                    {options.types.map((t) => (
                                        <option key={t.value} value={t.value}>
                                            {t.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="cli-tier">Nivel de Trato</Label>
                                <select
                                    id="cli-tier"
                                    value={form.data.tier}
                                    onChange={(e) => form.setData('tier', e.target.value)}
                                    className={selectClassName}
                                >
                                    {options.tiers.map((t) => (
                                        <option key={t.value} value={t.value}>
                                            {t.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="cli-phone">Teléfono</Label>
                                <Input
                                    id="cli-phone"
                                    type="text"
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="cli-email">Correo electrónico</Label>
                                <Input
                                    id="cli-email"
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                />
                                {pageErrors.email && <p className="text-xs text-destructive">{pageErrors.email}</p>}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="cli-company">Empresa / Representante (opcional)</Label>
                            <Input
                                id="cli-company"
                                type="text"
                                value={form.data.company_name}
                                onChange={(e) => form.setData('company_name', e.target.value)}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="cli-team">Equipo asignado</Label>
                                <select
                                    id="cli-team"
                                    value={form.data.team_id}
                                    onChange={(e) => form.setData('team_id', e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">General (todos)</option>
                                    {teams.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="cli-resp">Abogado responsable</Label>
                                <select
                                    id="cli-resp"
                                    value={form.data.responsible_id}
                                    onChange={(e) => form.setData('responsible_id', e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">Sin asignar</option>
                                    {users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="cli-date">Fecha especial (cumpleaños/aniv.)</Label>
                                <Input
                                    id="cli-date"
                                    type="date"
                                    value={form.data.special_date}
                                    onChange={(e) => form.setData('special_date', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="cli-date-label">Motivo de fecha</Label>
                                <Input
                                    id="cli-date-label"
                                    type="text"
                                    value={form.data.special_date_label}
                                    onChange={(e) => form.setData('special_date_label', e.target.value)}
                                    placeholder="Cumpleaños / Aniversario"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="cli-pref">Preferencias de trato especial</Label>
                            <Textarea
                                id="cli-pref"
                                rows={2}
                                value={form.data.preferences}
                                onChange={(e) => form.setData('preferences', e.target.value)}
                                placeholder="Ej. Prefiere café americano, recibir en Sala Ejecutiva, enviar arreglo en cumpleaños..."
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Guardar Cliente</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Historial 360° */}
            <Dialog open={!!historyClient} onOpenChange={(open) => !open && setHistoryClient(null)}>
                <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Historial 360° · {historyClient?.name}</DialogTitle>
                        <DialogDescription>
                            Citas en Agenda y llamadas registradas en Recepción.
                        </DialogDescription>
                    </DialogHeader>

                    {historyLoading ? (
                        <p className="text-sm text-muted-foreground py-8 text-center">Cargando historial...</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2.5">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                    <CalendarDays className="h-3.5 w-3.5 text-navy-800" />
                                    Citas ({historyData.appointments.length})
                                </h4>
                                {historyData.appointments.length === 0 ? (
                                    <p className="text-xs text-muted-foreground py-3">Sin citas registradas.</p>
                                ) : (
                                    <div className="space-y-2">
                                        {historyData.appointments.map((a) => (
                                            <div
                                                key={a.id}
                                                className="rounded-lg border border-border p-3 text-xs space-y-1"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-semibold text-foreground">{a.title}</span>
                                                    <Badge variant="secondary" className="text-[10px]">
                                                        {a.status_label}
                                                    </Badge>
                                                </div>
                                                <p className="text-muted-foreground">
                                                    {a.starts_label}
                                                    {a.room ? ` · ${a.room}` : ''}
                                                    {a.lawyer ? ` · ${a.lawyer}` : ''}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2.5">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                    <PhoneIncoming className="h-3.5 w-3.5 text-gold-600" />
                                    Llamadas ({historyData.calls.length})
                                </h4>
                                {historyData.calls.length === 0 ? (
                                    <p className="text-xs text-muted-foreground py-3">Sin llamadas registradas.</p>
                                ) : (
                                    <div className="space-y-2">
                                        {historyData.calls.map((c) => (
                                            <div
                                                key={c.id}
                                                className="rounded-lg border border-border p-3 text-xs space-y-1"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-semibold text-foreground">{c.subject}</span>
                                                    <Badge variant="secondary" className="text-[10px]">
                                                        {c.status_label}
                                                    </Badge>
                                                </div>
                                                <p className="text-muted-foreground">
                                                    {c.created_at}
                                                    {c.assignee ? ` · Atiende: ${c.assignee}` : ''}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <ConfirmModal
                open={pendingDelete !== null}
                title="Eliminar cliente"
                message={pendingDelete ? `¿Eliminar a "${pendingDelete.name}" de la cartera?` : ''}
                confirmLabel="Eliminar"
                onConfirm={() => {
                    if (!pendingDelete) return;
                    router.delete(`/clientes/${pendingDelete.id}`, {
                        preserveScroll: true,
                        onFinish: () => setPendingDelete(null),
                    });
                }}
                onCancel={() => setPendingDelete(null)}
            />
        </AppLayout>
    );
}
