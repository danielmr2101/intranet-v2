import ConfirmModal from '@/Components/ConfirmModal';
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
import AppLayout from '@/Layouts/AppLayout';
import { SharedPageProps, TeamItem, TeamMemberSummary } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Briefcase, Pencil, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface AreaOption {
    id: number;
    name: string;
}

interface Props {
    teams: TeamItem[];
    users: TeamMemberSummary[];
    areas: AreaOption[];
    canManage: boolean;
}

interface TeamFormState {
    name: string;
    description: string;
    lead_id: string;
    area_id: string;
    color: string;
    is_active: boolean;
    member_ids: number[];
}

const emptyForm: TeamFormState = {
    name: '',
    description: '',
    lead_id: '',
    area_id: '',
    color: '#0f2744',
    is_active: true,
    member_ids: [],
};

const selectClassName =
    'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function TeamsIndex({ teams, users, areas, canManage }: Props) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [pendingDelete, setPendingDelete] = useState<TeamItem | null>(null);

    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;
    const { data, setData, errors: formErrors, processing, clearErrors } = useForm<TeamFormState>(emptyForm);
    const errors = { ...pageErrors, ...formErrors };

    const openCreate = () => {
        setEditingId(null);
        setData(emptyForm);
        clearErrors();
        setModalOpen(true);
    };

    const openEdit = (team: TeamItem) => {
        setEditingId(team.id);
        clearErrors();
        setData({
            name: team.name,
            description: team.description ?? '',
            lead_id: team.lead_id ? String(team.lead_id) : '',
            area_id: team.area_id ? String(team.area_id) : '',
            color: team.color || '#0f2744',
            is_active: team.is_active,
            member_ids: team.members.map((m) => m.id),
        });
        setModalOpen(true);
    };

    const toggleMember = (userId: number) => {
        const exists = data.member_ids.includes(userId);
        setData(
            'member_ids',
            exists ? data.member_ids.filter((id) => id !== userId) : [...data.member_ids, userId]
        );
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        const payload = {
            name: data.name,
            description: data.description || null,
            lead_id: data.lead_id ? Number(data.lead_id) : null,
            area_id: data.area_id ? Number(data.area_id) : null,
            color: data.color,
            is_active: data.is_active,
            member_ids: data.member_ids,
        };

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                setEditingId(null);
            },
        };

        if (editingId !== null) {
            router.put(`/equipos/${editingId}`, payload, options);
        } else {
            router.post('/equipos', payload, options);
        }
    };

    const handleDelete = (team: TeamItem) => {
        setPendingDelete(team);
    };

    const confirmDelete = () => {
        if (!pendingDelete) return;
        router.delete(`/equipos/${pendingDelete.id}`, {
            preserveScroll: true,
            onFinish: () => setPendingDelete(null),
        });
    };

    return (
        <AppLayout title="Equipos">
            <Head title="Equipos" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Equipos de Abogados</h2>
                        <p className="text-sm text-muted-foreground">
                            Fuente única de verdad organizacional para Agenda, Ruleta, Organigrama y Votaciones.
                        </p>
                    </div>
                    {canManage && (
                        <Button type="button" onClick={openCreate}>
                            <Plus className="h-4 w-4" />
                            <span>Nuevo Equipo</span>
                        </Button>
                    )}
                </div>

                {teams.length === 0 ? (
                    <Card>
                        <CardContent className="p-10 text-center space-y-2">
                            <Briefcase className="h-8 w-8 mx-auto text-muted-foreground/60" />
                            <p className="text-sm font-semibold text-foreground">
                                No hay equipos registrados todavía
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {teams.map((team) => (
                            <Card key={team.id} className="overflow-hidden flex flex-col">
                                <div className="h-1.5" style={{ backgroundColor: team.color }} />
                                <CardContent className="p-5 flex-1 flex flex-col space-y-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <h3 className="text-base font-bold text-foreground">{team.name}</h3>
                                            {team.area && (
                                                <p className="text-xs font-medium text-navy-800 mt-0.5">
                                                    Área: {team.area.name}
                                                </p>
                                            )}
                                        </div>
                                        <Badge variant={team.is_active ? 'success' : 'secondary'}>
                                            {team.is_active ? 'Activo' : 'Inactivo'}
                                        </Badge>
                                    </div>

                                    {team.description && (
                                        <p className="text-sm text-muted-foreground">{team.description}</p>
                                    )}

                                    <div className="text-sm space-y-1">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Líder
                                        </p>
                                        <p className="text-foreground font-medium">
                                            {team.lead ? team.lead.name : 'Sin líder asignado'}
                                        </p>
                                    </div>

                                    <div className="space-y-2 flex-1">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Integrantes ({team.members.length})
                                        </p>
                                        {team.members.length === 0 ? (
                                            <p className="text-xs text-muted-foreground">Sin integrantes asignados</p>
                                        ) : (
                                            <div className="flex flex-wrap gap-1.5">
                                                {team.members.map((member) => (
                                                    <Badge key={member.id} variant="secondary" className="font-normal">
                                                        {member.name}
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {canManage && (
                                        <div className="pt-3 border-t border-border flex justify-end gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openEdit(team)}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                                <span>Editar</span>
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="text-destructive border-red-200 hover:bg-red-50"
                                                onClick={() => handleDelete(team)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                <span>Eliminar</span>
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal Crear / Editar Equipo */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{editingId !== null ? 'Editar Equipo' : 'Nuevo Equipo'}</DialogTitle>
                        <DialogDescription>
                            Configura el nombre, color, líder e integrantes del equipo.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div className="sm:col-span-3 space-y-1.5">
                                <Label htmlFor="team-name">Nombre del equipo</Label>
                                <Input
                                    id="team-name"
                                    type="text"
                                    required
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                />
                                {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="team-color">Color</Label>
                                <input
                                    id="team-color"
                                    type="color"
                                    value={data.color}
                                    onChange={(e) => setData('color', e.target.value)}
                                    className="h-9 w-full rounded-lg border border-input p-1 cursor-pointer bg-card"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="team-desc">Descripción</Label>
                            <Input
                                id="team-desc"
                                type="text"
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="team-area">Área</Label>
                                <select
                                    id="team-area"
                                    value={data.area_id}
                                    onChange={(e) => setData('area_id', e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">Sin área</option>
                                    {areas.map((area) => (
                                        <option key={area.id} value={area.id}>
                                            {area.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="team-lead">Abogado Líder</Label>
                                <select
                                    id="team-lead"
                                    value={data.lead_id}
                                    onChange={(e) => setData('lead_id', e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">Sin líder asignado</option>
                                    {users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Integrantes del equipo</Label>
                            <div className="max-h-44 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                                {users.map((u) => (
                                    <label
                                        key={u.id}
                                        className="flex items-center justify-between px-3 py-2 text-sm hover:bg-secondary/40 cursor-pointer"
                                    >
                                        <span className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={data.member_ids.includes(u.id)}
                                                onChange={() => toggleMember(u.id)}
                                                className="h-4 w-4 rounded border-input text-navy-900"
                                            />
                                            <span className="text-foreground">{u.name}</span>
                                        </span>
                                        <span className="text-xs text-muted-foreground">{u.email}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.is_active}
                                onChange={(e) => setData('is_active', e.target.checked)}
                                className="h-4 w-4 rounded border-input text-navy-900"
                            />
                            Equipo activo
                        </label>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={processing}>
                                Guardar
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmModal
                open={pendingDelete !== null}
                title="Eliminar equipo"
                message={
                    pendingDelete
                        ? `¿Eliminar el equipo "${pendingDelete.name}"? Sus integrantes quedarán sin equipo asignado.`
                        : ''
                }
                confirmLabel="Eliminar"
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            />
        </AppLayout>
    );
}
