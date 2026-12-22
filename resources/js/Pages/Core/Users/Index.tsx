import Pagination from '@/Components/Pagination';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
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
import AppLayout from '@/Layouts/AppLayout';
import { PaginationMeta, SharedPageProps, UserRole } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Power, Search } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface UserRow {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    role_label: string;
    is_active: boolean;
    team_id: number | null;
    vacation_days_balance: number;
    team: { id: number; name: string; color: string } | null;
}

interface Props {
    users: UserRow[];
    pagination: PaginationMeta;
    search: string;
    teams: { id: number; name: string }[];
    roles: { value: UserRole; label: string }[];
    canChangeRoles: boolean;
}

const selectClassName =
    'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:bg-secondary disabled:opacity-70';

export default function UsersIndex({
    users,
    pagination,
    search,
    teams,
    roles,
    canChangeRoles,
}: Props) {
    const [searchQuery, setSearchQuery] = useState(search);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);

    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;

    const form = useForm({
        name: '',
        email: '',
        password: '',
        role: 'collaborator' as UserRole,
        team_id: '',
        vacation_days_balance: '12',
    });

    const openCreate = () => {
        setEditingId(null);
        form.reset();
        setModalOpen(true);
    };

    const openEdit = (u: UserRow) => {
        setEditingId(u.id);
        form.setData({
            name: u.name,
            email: u.email,
            password: '',
            role: u.role,
            team_id: u.team_id ? String(u.team_id) : '',
            vacation_days_balance: String(u.vacation_days_balance),
        });
        setModalOpen(true);
    };

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get('/usuarios', searchQuery.trim() ? { q: searchQuery.trim() } : {}, { preserveState: true });
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        const payload = {
            name: form.data.name,
            email: form.data.email,
            role: form.data.role,
            team_id: form.data.team_id ? Number(form.data.team_id) : null,
            vacation_days_balance: Number(form.data.vacation_days_balance || 12),
            ...(editingId === null ? { password: form.data.password } : {}),
        };

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                setEditingId(null);
                form.reset();
            },
        };

        if (editingId !== null) {
            router.put(`/usuarios/${editingId}`, payload, options);
        } else {
            router.post('/usuarios', payload, options);
        }
    };

    return (
        <AppLayout title="Usuarios">
            <Head title="Usuarios" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Gestión de Usuarios</h2>
                        <p className="text-sm text-muted-foreground">
                            Alta de cuentas, asignación de equipo, saldo vacacional y control de acceso.
                        </p>
                    </div>
                    <Button type="button" onClick={openCreate} className="shrink-0">
                        <Plus className="h-4 w-4" />
                        <span>Nuevo Usuario</span>
                    </Button>
                </div>

                <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Buscar por nombre o correo..."
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="secondary">
                        Buscar
                    </Button>
                </form>

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nombre</TableHead>
                            <TableHead>Rol</TableHead>
                            <TableHead>Equipo</TableHead>
                            <TableHead>Vacaciones</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.map((u) => (
                            <TableRow key={u.id}>
                                <TableCell>
                                    <p className="font-semibold text-foreground">{u.name}</p>
                                    <p className="text-xs text-muted-foreground">{u.email}</p>
                                </TableCell>
                                <TableCell>
                                    <Badge variant="secondary" className="font-medium">
                                        {u.role_label}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-xs">
                                    {u.team ? (
                                        <span
                                            className="inline-flex whitespace-nowrap px-2.5 py-0.5 rounded-full text-white font-semibold"
                                            style={{ backgroundColor: u.team.color }}
                                        >
                                            {u.team.name}
                                        </span>
                                    ) : (
                                        <span className="text-muted-foreground">Sin equipo</span>
                                    )}
                                </TableCell>
                                <TableCell className="text-xs text-foreground tabular-nums">
                                    {u.vacation_days_balance} días
                                </TableCell>
                                <TableCell>
                                    <Badge variant={u.is_active ? 'success' : 'destructive'}>
                                        {u.is_active ? 'Activo' : 'Inactivo'}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right space-x-1 whitespace-nowrap">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => openEdit(u)}
                                        className="text-navy-800"
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                        <span>Editar</span>
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() =>
                                            router.post(`/usuarios/${u.id}/estado`, {}, { preserveScroll: true })
                                        }
                                        className="text-muted-foreground"
                                    >
                                        <Power className="h-3.5 w-3.5" />
                                        <span>{u.is_active ? 'Desactivar' : 'Activar'}</span>
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                <Pagination meta={pagination} />
            </div>

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingId !== null ? 'Editar Usuario' : 'Nuevo Usuario'}</DialogTitle>
                        <DialogDescription>
                            Configura los datos de acceso, rol y saldo vacacional.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="user-name">Nombre</Label>
                            <Input
                                id="user-name"
                                type="text"
                                required
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                            />
                            {pageErrors.name && <p className="text-xs text-destructive">{pageErrors.name}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="user-email">Correo</Label>
                            <Input
                                id="user-email"
                                type="email"
                                required
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                            />
                            {pageErrors.email && <p className="text-xs text-destructive">{pageErrors.email}</p>}
                        </div>
                        {editingId === null && (
                            <div className="space-y-1.5">
                                <Label htmlFor="user-pass">Contraseña inicial</Label>
                                <Input
                                    id="user-pass"
                                    type="password"
                                    required
                                    minLength={8}
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                />
                                {pageErrors.password && (
                                    <p className="text-xs text-destructive">{pageErrors.password}</p>
                                )}
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="user-role">Rol</Label>
                                <select
                                    id="user-role"
                                    disabled={!canChangeRoles}
                                    value={form.data.role}
                                    onChange={(e) => form.setData('role', e.target.value as UserRole)}
                                    className={selectClassName}
                                >
                                    {roles.map((r) => (
                                        <option key={r.value} value={r.value}>
                                            {r.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="user-vac">Días vacaciones</Label>
                                <Input
                                    id="user-vac"
                                    type="number"
                                    min={0}
                                    max={60}
                                    value={form.data.vacation_days_balance}
                                    onChange={(e) => form.setData('vacation_days_balance', e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="user-team">Equipo</Label>
                            <select
                                id="user-team"
                                value={form.data.team_id}
                                onChange={(e) => form.setData('team_id', e.target.value)}
                                className={selectClassName}
                            >
                                <option value="">Sin equipo</option>
                                {teams.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Guardar</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
