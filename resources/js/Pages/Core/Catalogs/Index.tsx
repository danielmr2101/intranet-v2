import ConfirmModal from '@/Components/ConfirmModal';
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
import { cn } from '@/lib/utils';
import {
    AreaItem,
    CatalogKey,
    HolidayItem,
    PositionItem,
    RoomItem,
    SharedPageProps,
    VehicleItem,
} from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface CatalogsPayload {
    areas: AreaItem[];
    positions: PositionItem[];
    rooms: RoomItem[];
    vehicles: VehicleItem[];
    holidays: HolidayItem[];
}

interface Props {
    catalogs: CatalogsPayload;
    activeTab: CatalogKey;
    canManage: boolean;
}

const TABS: { key: CatalogKey; label: string; singular: string; createLabel: string }[] = [
    { key: 'areas', label: 'Áreas', singular: 'Área', createLabel: 'Nueva Área' },
    { key: 'positions', label: 'Puestos', singular: 'Puesto', createLabel: 'Nuevo Puesto' },
    { key: 'rooms', label: 'Salas', singular: 'Sala', createLabel: 'Nueva Sala' },
    { key: 'vehicles', label: 'Vehículos', singular: 'Vehículo', createLabel: 'Nuevo Vehículo' },
    { key: 'holidays', label: 'Días Festivos', singular: 'Día Festivo', createLabel: 'Nuevo Día Festivo' },
];

const selectClassName =
    'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

type CatalogFormState = {
    name: string;
    description: string;
    area_id: string;
    location: string;
    capacity: string;
    plate: string;
    brand: string;
    model: string;
    year: string;
    date: string;
    is_active: boolean;
    is_mandatory: boolean;
};

const emptyForm: CatalogFormState = {
    name: '',
    description: '',
    area_id: '',
    location: '',
    capacity: '4',
    plate: '',
    brand: '',
    model: '',
    year: '',
    date: '',
    is_active: true,
    is_mandatory: true,
};

export default function CatalogsIndex({ catalogs, activeTab, canManage }: Props) {
    const [tab, setTab] = useState<CatalogKey>(activeTab);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [pendingDelete, setPendingDelete] = useState<{ id: number; label: string } | null>(null);

    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;
    const { data, setData, post, put, processing, errors: formErrors, clearErrors } =
        useForm<CatalogFormState>(emptyForm);
    const errors = { ...pageErrors, ...formErrors };

    const currentTabMeta = TABS.find((t) => t.key === tab) ?? TABS[0];

    const switchTab = (nextTab: CatalogKey) => {
        setTab(nextTab);
        setModalOpen(false);
        setEditingId(null);
        clearErrors();
    };

    const openCreate = () => {
        setEditingId(null);
        setData(emptyForm);
        clearErrors();
        setModalOpen(true);
    };

    const openEdit = (item: Record<string, unknown>) => {
        setEditingId(Number(item.id));
        clearErrors();
        setData({
            name: String(item.name ?? ''),
            description: String(item.description ?? ''),
            area_id: item.area_id ? String(item.area_id) : '',
            location: String(item.location ?? ''),
            capacity: item.capacity !== undefined && item.capacity !== null ? String(item.capacity) : '4',
            plate: String(item.plate ?? ''),
            brand: String(item.brand ?? ''),
            model: String(item.model ?? ''),
            year: item.year !== undefined && item.year !== null ? String(item.year) : '',
            date: String(item.date ?? '').slice(0, 10),
            is_active: item.is_active !== undefined ? Boolean(item.is_active) : true,
            is_mandatory: item.is_mandatory !== undefined ? Boolean(item.is_mandatory) : true,
        });
        setModalOpen(true);
    };

    const buildPayload = (): Record<string, unknown> => {
        switch (tab) {
            case 'areas':
                return {
                    name: data.name,
                    description: data.description || null,
                    is_active: data.is_active,
                };
            case 'positions':
                return {
                    name: data.name,
                    area_id: data.area_id ? Number(data.area_id) : null,
                    is_active: data.is_active,
                };
            case 'rooms':
                return {
                    name: data.name,
                    location: data.location || null,
                    capacity: Number(data.capacity || 4),
                    is_active: data.is_active,
                };
            case 'vehicles':
                return {
                    name: data.name,
                    plate: data.plate,
                    brand: data.brand || null,
                    model: data.model || null,
                    year: data.year ? Number(data.year) : null,
                    is_active: data.is_active,
                };
            case 'holidays':
                return {
                    name: data.name,
                    date: data.date,
                    is_mandatory: data.is_mandatory,
                };
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        const payload = buildPayload();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                setEditingId(null);
            },
        };

        if (editingId !== null) {
            router.put(`/catalogos/${tab}/${editingId}`, payload as Record<string, any>, options);
        } else {
            router.post(`/catalogos/${tab}`, payload as Record<string, any>, options);
        }
    };

    const handleDelete = (id: number, label: string) => {
        setPendingDelete({ id, label });
    };

    const confirmDelete = () => {
        if (!pendingDelete) return;
        router.delete(`/catalogos/${tab}/${pendingDelete.id}`, {
            preserveScroll: true,
            onFinish: () => setPendingDelete(null),
        });
    };

    void post;
    void put;

    return (
        <AppLayout title="Catálogos">
            <Head title="Catálogos" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Catálogos Base</h2>
                        <p className="text-sm text-muted-foreground">
                            Administración centralizada de áreas, puestos, salas, vehículos y días festivos.
                        </p>
                    </div>
                    {canManage && (
                        <Button type="button" onClick={openCreate} className="shrink-0">
                            <Plus className="h-4 w-4" />
                            <span>{currentTabMeta.createLabel}</span>
                        </Button>
                    )}
                </div>

                {/* Tabs */}
                <div className="border-b border-border overflow-x-auto">
                    <nav className="flex gap-1 min-w-max" aria-label="Pestañas de catálogos">
                        {TABS.map((t) => {
                            const count = catalogs[t.key].length;
                            const isActive = t.key === tab;
                            return (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => switchTab(t.key)}
                                    className={cn(
                                        'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer flex items-center gap-2',
                                        isActive
                                            ? 'border-navy-900 text-navy-900 font-semibold'
                                            : 'border-transparent text-muted-foreground hover:text-foreground hover:border-slate-300'
                                    )}
                                >
                                    <span>{t.label}</span>
                                    <Badge variant={isActive ? 'gold' : 'secondary'} className="px-1.5 py-0 text-[11px]">
                                        {count}
                                    </Badge>
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Table */}
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nombre</TableHead>
                            {tab === 'areas' && <TableHead>Descripción</TableHead>}
                            {tab === 'positions' && <TableHead>Área</TableHead>}
                            {tab === 'rooms' && (
                                <>
                                    <TableHead>Ubicación</TableHead>
                                    <TableHead>Capacidad</TableHead>
                                </>
                            )}
                            {tab === 'vehicles' && (
                                <>
                                    <TableHead>Placa</TableHead>
                                    <TableHead>Marca / Modelo</TableHead>
                                    <TableHead>Año</TableHead>
                                </>
                            )}
                            {tab === 'holidays' && (
                                <>
                                    <TableHead>Fecha</TableHead>
                                    <TableHead>Tipo</TableHead>
                                </>
                            )}
                            {tab !== 'holidays' && <TableHead>Estado</TableHead>}
                            {canManage && <TableHead className="text-right">Acciones</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {catalogs[tab].length === 0 && (
                            <TableRow>
                                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                                    No hay registros en {currentTabMeta.label}.
                                </TableCell>
                            </TableRow>
                        )}

                        {tab === 'areas' &&
                            catalogs.areas.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.name}</TableCell>
                                    <TableCell className="text-muted-foreground">{item.description ?? '—'}</TableCell>
                                    <TableCell>
                                        <StatusBadge active={item.is_active} />
                                    </TableCell>
                                    {canManage && (
                                        <ActionButtons
                                            onEdit={() => openEdit(item as unknown as Record<string, unknown>)}
                                            onDelete={() => handleDelete(item.id, item.name)}
                                        />
                                    )}
                                </TableRow>
                            ))}

                        {tab === 'positions' &&
                            catalogs.positions.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.name}</TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {item.area?.name ?? 'Sin área'}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge active={item.is_active} />
                                    </TableCell>
                                    {canManage && (
                                        <ActionButtons
                                            onEdit={() => openEdit(item as unknown as Record<string, unknown>)}
                                            onDelete={() => handleDelete(item.id, item.name)}
                                        />
                                    )}
                                </TableRow>
                            ))}

                        {tab === 'rooms' &&
                            catalogs.rooms.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.name}</TableCell>
                                    <TableCell className="text-muted-foreground">{item.location ?? '—'}</TableCell>
                                    <TableCell className="text-muted-foreground tabular-nums">
                                        {item.capacity} personas
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge active={item.is_active} />
                                    </TableCell>
                                    {canManage && (
                                        <ActionButtons
                                            onEdit={() => openEdit(item as unknown as Record<string, unknown>)}
                                            onDelete={() => handleDelete(item.id, item.name)}
                                        />
                                    )}
                                </TableRow>
                            ))}

                        {tab === 'vehicles' &&
                            catalogs.vehicles.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.name}</TableCell>
                                    <TableCell className="font-mono text-xs">{item.plate}</TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {[item.brand, item.model].filter(Boolean).join(' ') || '—'}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground tabular-nums">
                                        {item.year ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge active={item.is_active} />
                                    </TableCell>
                                    {canManage && (
                                        <ActionButtons
                                            onEdit={() => openEdit(item as unknown as Record<string, unknown>)}
                                            onDelete={() => handleDelete(item.id, item.name)}
                                        />
                                    )}
                                </TableRow>
                            ))}

                        {tab === 'holidays' &&
                            catalogs.holidays.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.name}</TableCell>
                                    <TableCell className="text-muted-foreground tabular-nums">{item.date}</TableCell>
                                    <TableCell>
                                        <Badge variant={item.is_mandatory ? 'info' : 'secondary'}>
                                            {item.is_mandatory ? 'Oficial / Obligatorio' : 'Interno'}
                                        </Badge>
                                    </TableCell>
                                    {canManage && (
                                        <ActionButtons
                                            onEdit={() => openEdit(item as unknown as Record<string, unknown>)}
                                            onDelete={() => handleDelete(item.id, item.name)}
                                        />
                                    )}
                                </TableRow>
                            ))}
                    </TableBody>
                </Table>
            </div>

            {/* Modal Crear / Editar */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editingId !== null ? 'Editar' : 'Nuevo'} {currentTabMeta.singular}
                        </DialogTitle>
                        <DialogDescription>Completa los datos del registro.</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="cat-name">Nombre</Label>
                            <Input
                                id="cat-name"
                                type="text"
                                required
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                            />
                            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                        </div>

                        {tab === 'areas' && (
                            <div className="space-y-1.5">
                                <Label htmlFor="cat-desc">Descripción</Label>
                                <Input
                                    id="cat-desc"
                                    type="text"
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                />
                            </div>
                        )}

                        {tab === 'positions' && (
                            <div className="space-y-1.5">
                                <Label htmlFor="cat-area">Área</Label>
                                <select
                                    id="cat-area"
                                    value={data.area_id}
                                    onChange={(e) => setData('area_id', e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">Sin área asignada</option>
                                    {catalogs.areas.map((area) => (
                                        <option key={area.id} value={area.id}>
                                            {area.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {tab === 'rooms' && (
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="cat-loc">Ubicación</Label>
                                    <Input
                                        id="cat-loc"
                                        type="text"
                                        value={data.location}
                                        onChange={(e) => setData('location', e.target.value)}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="cat-cap">Capacidad</Label>
                                    <Input
                                        id="cat-cap"
                                        type="number"
                                        min={1}
                                        required
                                        value={data.capacity}
                                        onChange={(e) => setData('capacity', e.target.value)}
                                    />
                                </div>
                            </div>
                        )}

                        {tab === 'vehicles' && (
                            <>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="cat-plate">Placa</Label>
                                        <Input
                                            id="cat-plate"
                                            type="text"
                                            required
                                            value={data.plate}
                                            onChange={(e) => setData('plate', e.target.value)}
                                        />
                                        {errors.plate && <p className="text-xs text-destructive">{errors.plate}</p>}
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="cat-year">Año</Label>
                                        <Input
                                            id="cat-year"
                                            type="number"
                                            min={1990}
                                            max={2100}
                                            value={data.year}
                                            onChange={(e) => setData('year', e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="cat-brand">Marca</Label>
                                        <Input
                                            id="cat-brand"
                                            type="text"
                                            value={data.brand}
                                            onChange={(e) => setData('brand', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="cat-model">Modelo</Label>
                                        <Input
                                            id="cat-model"
                                            type="text"
                                            value={data.model}
                                            onChange={(e) => setData('model', e.target.value)}
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        {tab === 'holidays' && (
                            <>
                                <div className="space-y-1.5">
                                    <Label htmlFor="cat-date">Fecha</Label>
                                    <Input
                                        id="cat-date"
                                        type="date"
                                        required
                                        value={data.date}
                                        onChange={(e) => setData('date', e.target.value)}
                                    />
                                    {errors.date && <p className="text-xs text-destructive">{errors.date}</p>}
                                </div>
                                <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={data.is_mandatory}
                                        onChange={(e) => setData('is_mandatory', e.target.checked)}
                                        className="h-4 w-4 rounded border-input text-navy-900"
                                    />
                                    Día festivo oficial / obligatorio
                                </label>
                            </>
                        )}

                        {tab !== 'holidays' && (
                            <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.is_active}
                                    onChange={(e) => setData('is_active', e.target.checked)}
                                    className="h-4 w-4 rounded border-input text-navy-900"
                                />
                                Activo
                            </label>
                        )}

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
                title="Eliminar registro de catálogo"
                message={
                    pendingDelete ? `¿Eliminar "${pendingDelete.label}" de ${currentTabMeta.label}?` : ''
                }
                confirmLabel="Eliminar"
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            />
        </AppLayout>
    );
}

function StatusBadge({ active }: { active: boolean }) {
    return <Badge variant={active ? 'success' : 'secondary'}>{active ? 'Activo' : 'Inactivo'}</Badge>;
}

function ActionButtons({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
    return (
        <TableCell className="text-right whitespace-nowrap space-x-1">
            <Button type="button" size="sm" variant="ghost" onClick={onEdit} className="text-navy-800">
                <Pencil className="h-3.5 w-3.5" />
                <span>Editar</span>
            </Button>
            <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={onDelete}
                className="text-destructive hover:bg-red-50"
            >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Eliminar</span>
            </Button>
        </TableCell>
    );
}
