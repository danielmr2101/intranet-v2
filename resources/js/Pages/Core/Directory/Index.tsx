import { Avatar, AvatarFallback } from '@/Components/ui/avatar';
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
import AppLayout from '@/Layouts/AppLayout';
import { cn } from '@/lib/utils';
import { DirectoryUser, OrgTreeNode, SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { ChevronDown, ChevronRight, GitFork, Search, Settings2, Users } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

interface OptionItem {
    id: number;
    name: string;
}

interface TeamOption extends OptionItem {
    color: string;
}

interface Props {
    users: DirectoryUser[];
    orgTree: OrgTreeNode[];
    areas: OptionItem[];
    positions: (OptionItem & { area_id: number | null })[];
    teams: TeamOption[];
    canManage: boolean;
}

type ViewTab = 'directory' | 'orgchart';

const selectClassName =
    'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function initials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

export default function DirectoryIndex({
    users,
    orgTree,
    areas,
    positions,
    teams,
    canManage,
}: Props) {
    const [tab, setTab] = useState<ViewTab>('directory');
    const [search, setSearch] = useState('');
    const [areaFilter, setAreaFilter] = useState('');
    const [teamFilter, setTeamFilter] = useState('');
    const [selectedNode, setSelectedNode] = useState<OrgTreeNode | null>(orgTree[0] ?? null);
    const [collapsedIds, setCollapsedIds] = useState<Record<number, boolean>>({});

    const [editingUser, setEditingUser] = useState<DirectoryUser | null>(null);
    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;
    const { data, setData, errors: formErrors, processing, clearErrors } = useForm({
        area_id: '',
        position_id: '',
        team_id: '',
        manager_id: '',
    });
    const errors = { ...pageErrors, ...formErrors };

    const filteredUsers = useMemo(() => {
        const q = search.trim().toLowerCase();
        return users.filter((u) => {
            const matchesSearch =
                q === '' ||
                u.name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                (u.position?.name.toLowerCase().includes(q) ?? false);
            const matchesArea = areaFilter === '' || String(u.area_id ?? '') === areaFilter;
            const matchesTeam = teamFilter === '' || String(u.team_id ?? '') === teamFilter;
            return matchesSearch && matchesArea && matchesTeam;
        });
    }, [users, search, areaFilter, teamFilter]);

    const openEditOrg = (user: DirectoryUser) => {
        setEditingUser(user);
        clearErrors();
        setData({
            area_id: user.area_id ? String(user.area_id) : '',
            position_id: user.position_id ? String(user.position_id) : '',
            team_id: user.team_id ? String(user.team_id) : '',
            manager_id: user.manager_id ? String(user.manager_id) : '',
        });
    };

    const handleSaveOrg = (e: FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;

        router.put(
            `/directorio/${editingUser.id}/organizacion`,
            {
                area_id: data.area_id ? Number(data.area_id) : null,
                position_id: data.position_id ? Number(data.position_id) : null,
                team_id: data.team_id ? Number(data.team_id) : null,
                manager_id: data.manager_id ? Number(data.manager_id) : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => setEditingUser(null),
            }
        );
    };

    const toggleCollapse = (id: number) => {
        setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    return (
        <AppLayout title="Directorio y Organigrama">
            <Head title="Directorio y Organigrama" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">
                            Directorio y Mapa Jerárquico
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Consulta colaboradores, equipos, áreas y relaciones de reporte.
                        </p>
                    </div>

                    <div className="inline-flex rounded-lg bg-secondary p-1 self-start">
                        <button
                            type="button"
                            onClick={() => setTab('directory')}
                            className={cn(
                                'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer',
                                tab === 'directory'
                                    ? 'bg-card text-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            )}
                        >
                            <Users className="h-4 w-4" />
                            <span>Directorio ({users.length})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('orgchart')}
                            className={cn(
                                'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer',
                                tab === 'orgchart'
                                    ? 'bg-card text-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            )}
                        >
                            <GitFork className="h-4 w-4" />
                            <span>Mapa Jerárquico</span>
                        </button>
                    </div>
                </div>

                {tab === 'directory' && (
                    <div className="space-y-4">
                        {/* Filters */}
                        <Card>
                            <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        type="search"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Buscar por nombre, correo o puesto..."
                                        className="pl-9"
                                    />
                                </div>
                                <select
                                    value={areaFilter}
                                    onChange={(e) => setAreaFilter(e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">Todas las áreas</option>
                                    {areas.map((a) => (
                                        <option key={a.id} value={a.id}>
                                            {a.name}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    value={teamFilter}
                                    onChange={(e) => setTeamFilter(e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">Todos los equipos</option>
                                    {teams.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.name}
                                        </option>
                                    ))}
                                </select>
                            </CardContent>
                        </Card>

                        {/* Directory grid */}
                        {filteredUsers.length === 0 ? (
                            <Card>
                                <CardContent className="p-10 text-center space-y-2">
                                    <Users className="h-8 w-8 mx-auto text-muted-foreground/60" />
                                    <p className="text-sm font-semibold text-foreground">
                                        No se encontraron colaboradores con esos filtros
                                    </p>
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                {filteredUsers.map((u) => (
                                    <Card key={u.id} className="flex flex-col justify-between">
                                        <CardContent className="p-5 flex flex-col justify-between gap-4 h-full">
                                            <div className="flex items-start gap-3.5">
                                                <Avatar className="h-11 w-11 shrink-0">
                                                    <AvatarFallback className="bg-navy-900 text-gold-300 font-bold">
                                                        {initials(u.name)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="font-bold text-foreground truncate">{u.name}</h3>
                                                    <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                                        <Badge variant="secondary" className="text-[11px]">
                                                            {u.role_label}
                                                        </Badge>
                                                        {u.team && (
                                                            <span
                                                                className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold text-white"
                                                                style={{ backgroundColor: u.team.color }}
                                                            >
                                                                {u.team.name}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <dl className="grid grid-cols-2 gap-2 text-xs border-t border-border pt-3">
                                                <div>
                                                    <dt className="text-muted-foreground">Área</dt>
                                                    <dd className="font-medium text-foreground">
                                                        {u.area?.name ?? '—'}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">Puesto</dt>
                                                    <dd className="font-medium text-foreground">
                                                        {u.position?.name ?? '—'}
                                                    </dd>
                                                </div>
                                                <div className="col-span-2">
                                                    <dt className="text-muted-foreground">Reporta a</dt>
                                                    <dd className="font-medium text-foreground">
                                                        {u.manager?.name ?? 'Dirección / Raíz'}
                                                    </dd>
                                                </div>
                                            </dl>

                                            {canManage && (
                                                <div className="flex justify-end border-t border-border pt-2.5">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => openEditOrg(u)}
                                                        className="text-navy-800"
                                                    >
                                                        <Settings2 className="h-3.5 w-3.5" />
                                                        <span>Asignar estructura</span>
                                                    </Button>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {tab === 'orgchart' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                        <Card className="lg:col-span-2">
                            <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Árbol de Reporte
                                </CardTitle>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setCollapsedIds({})}
                                    className="text-xs text-navy-800"
                                >
                                    Expandir todo
                                </Button>
                            </CardHeader>
                            <CardContent>
                                {orgTree.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">No hay nodos en el organigrama.</p>
                                ) : (
                                    <div className="space-y-2">
                                        {orgTree.map((root) => (
                                            <OrgNodeBranch
                                                key={root.id}
                                                node={root}
                                                depth={0}
                                                selectedId={selectedNode?.id ?? null}
                                                collapsedIds={collapsedIds}
                                                onSelect={setSelectedNode}
                                                onToggleCollapse={toggleCollapse}
                                            />
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Detail panel */}
                        <Card className="sticky top-20">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Detalle del Colaborador
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {selectedNode ? (
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-12 w-12">
                                                <AvatarFallback className="bg-navy-900 text-gold-300 font-bold">
                                                    {initials(selectedNode.name)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0">
                                                <p className="font-bold text-foreground truncate">
                                                    {selectedNode.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground truncate">
                                                    {selectedNode.email}
                                                </p>
                                            </div>
                                        </div>

                                        <dl className="space-y-2 text-sm border-t border-border pt-3">
                                            <div className="flex justify-between gap-2">
                                                <dt className="text-muted-foreground">Rol</dt>
                                                <dd className="font-medium text-foreground">
                                                    {selectedNode.role_label}
                                                </dd>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                                <dt className="text-muted-foreground">Área</dt>
                                                <dd className="font-medium text-foreground">
                                                    {selectedNode.area?.name ?? '—'}
                                                </dd>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                                <dt className="text-muted-foreground">Puesto</dt>
                                                <dd className="font-medium text-foreground">
                                                    {selectedNode.position?.name ?? '—'}
                                                </dd>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                                <dt className="text-muted-foreground">Equipo</dt>
                                                <dd className="font-medium text-foreground">
                                                    {selectedNode.team?.name ?? '—'}
                                                </dd>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                                <dt className="text-muted-foreground">Reportes directos</dt>
                                                <dd className="font-medium text-foreground tabular-nums">
                                                    {selectedNode.children.length}
                                                </dd>
                                            </div>
                                        </dl>

                                        {canManage && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openEditOrg(selectedNode)}
                                                className="w-full"
                                            >
                                                <Settings2 className="h-3.5 w-3.5" />
                                                <span>Editar asignación organizacional</span>
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        Selecciona una persona del árbol para ver su detalle.
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>

            {/* Modal Asignación Organizacional */}
            <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Estructura: {editingUser?.name}</DialogTitle>
                        <DialogDescription>
                            Asigna área, puesto, equipo y jefe directo para el organigrama.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSaveOrg} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="org-area">Área</Label>
                            <select
                                id="org-area"
                                value={data.area_id}
                                onChange={(e) => setData('area_id', e.target.value)}
                                className={selectClassName}
                            >
                                <option value="">Sin área</option>
                                {areas.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="org-pos">Puesto</Label>
                            <select
                                id="org-pos"
                                value={data.position_id}
                                onChange={(e) => setData('position_id', e.target.value)}
                                className={selectClassName}
                            >
                                <option value="">Sin puesto</option>
                                {positions.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="org-team">Equipo</Label>
                            <select
                                id="org-team"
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
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="org-mgr">Jefe directo</Label>
                            <select
                                id="org-mgr"
                                value={data.manager_id}
                                onChange={(e) => setData('manager_id', e.target.value)}
                                className={selectClassName}
                            >
                                <option value="">Sin jefe directo (Raíz)</option>
                                {users
                                    .filter((u) => u.id !== editingUser?.id)
                                    .map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.name}
                                        </option>
                                    ))}
                            </select>
                            {errors.manager_id && (
                                <p className="text-xs text-destructive">{errors.manager_id}</p>
                            )}
                        </div>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setEditingUser(null)}>
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={processing}>
                                Guardar
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

interface OrgNodeBranchProps {
    node: OrgTreeNode;
    depth: number;
    selectedId: number | null;
    collapsedIds: Record<number, boolean>;
    onSelect: (node: OrgTreeNode) => void;
    onToggleCollapse: (id: number) => void;
}

function OrgNodeBranch({
    node,
    depth,
    selectedId,
    collapsedIds,
    onSelect,
    onToggleCollapse,
}: OrgNodeBranchProps) {
    const hasChildren = node.children.length > 0;
    const isCollapsed = Boolean(collapsedIds[node.id]);
    const isSelected = selectedId === node.id;

    return (
        <div className={depth > 0 ? 'ml-5 pl-4 border-l border-border space-y-2' : 'space-y-2'}>
            <div
                className={cn(
                    'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors',
                    isSelected
                        ? 'border-navy-800 bg-navy-50/80'
                        : 'border-border bg-secondary/30 hover:bg-secondary/60'
                )}
            >
                <button
                    type="button"
                    onClick={() => onSelect(node)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                >
                    <span
                        className="h-8 w-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: node.team?.color ?? '#0f2744' }}
                    >
                        {initials(node.name)}
                    </span>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">{node.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                            {node.position?.name ?? node.role_label}
                            {node.area ? ` · ${node.area.name}` : ''}
                        </p>
                    </div>
                </button>

                {hasChildren && (
                    <button
                        type="button"
                        onClick={() => onToggleCollapse(node.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-muted-foreground hover:bg-secondary cursor-pointer shrink-0"
                        aria-label={isCollapsed ? 'Expandir' : 'Colapsar'}
                    >
                        {isCollapsed ? (
                            <>
                                <ChevronRight className="h-3.5 w-3.5" />
                                <span>{node.children.length}</span>
                            </>
                        ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                        )}
                    </button>
                )}
            </div>

            {hasChildren && !isCollapsed && (
                <div className="space-y-2">
                    {node.children.map((child) => (
                        <OrgNodeBranch
                            key={child.id}
                            node={child}
                            depth={depth + 1}
                            selectedId={selectedId}
                            collapsedIds={collapsedIds}
                            onSelect={onSelect}
                            onToggleCollapse={onToggleCollapse}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
