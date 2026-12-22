import Pagination from '@/Components/Pagination';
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
import { PaginationMeta, SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Car, Fuel, Gauge, LogIn, LogOut, Plus, XCircle } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface VehicleOption {
    id: number;
    name: string;
    plate: string;
    brand: string | null;
    model: string | null;
    year: number | null;
}

interface ReservationItem {
    id: number;
    purpose: string;
    destination: string | null;
    starts_label: string;
    ends_label: string;
    status: string;
    status_label: string;
    km_out: number | null;
    fuel_out: number | null;
    km_in: number | null;
    fuel_in: number | null;
    notes: string | null;
    vehicle: { id: number; name: string; plate: string } | null;
    driver: { id: number; name: string } | null;
    can_check_out: boolean;
    can_check_in: boolean;
    can_cancel: boolean;
}

interface Props {
    vehicles: VehicleOption[];
    reservations: ReservationItem[];
    pagination?: PaginationMeta;
}

const STATUS_VARIANTS: Record<string, 'info' | 'warning' | 'success' | 'destructive' | 'secondary'> = {
    reserved: 'info',
    checked_out: 'warning',
    completed: 'success',
    cancelled: 'destructive',
};

const selectClassName =
    'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function FleetIndex({ vehicles, reservations, pagination }: Props) {
    const [reserveOpen, setReserveOpen] = useState(false);
    const [checkOutTarget, setCheckOutTarget] = useState<ReservationItem | null>(null);
    const [checkInTarget, setCheckInTarget] = useState<ReservationItem | null>(null);

    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;

    const reserveForm = useForm({
        vehicle_id: vehicles[0] ? String(vehicles[0].id) : '',
        purpose: '',
        destination: '',
        starts_at: '',
        ends_at: '',
    });

    const checkOutForm = useForm({
        km_out: '',
        fuel_out: '100',
    });

    const checkInForm = useForm({
        km_in: '',
        fuel_in: '100',
        notes: '',
    });

    const handleReserveSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.post(
            '/flotilla',
            {
                ...reserveForm.data,
                vehicle_id: Number(reserveForm.data.vehicle_id),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    reserveForm.reset('purpose', 'destination', 'starts_at', 'ends_at');
                    setReserveOpen(false);
                },
            }
        );
    };

    const handleCheckOutSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!checkOutTarget) return;

        router.post(
            `/flotilla/${checkOutTarget.id}/check-out`,
            {
                km_out: Number(checkOutForm.data.km_out),
                fuel_out: Number(checkOutForm.data.fuel_out),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    checkOutForm.reset();
                    setCheckOutTarget(null);
                },
            }
        );
    };

    const handleCheckInSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!checkInTarget) return;

        router.post(
            `/flotilla/${checkInTarget.id}/check-in`,
            {
                km_in: Number(checkInForm.data.km_in),
                fuel_in: Number(checkInForm.data.fuel_in),
                notes: checkInForm.data.notes || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    checkInForm.reset();
                    setCheckInTarget(null);
                },
            }
        );
    };

    return (
        <AppLayout title="Flotilla">
            <Head title="Flotilla" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">
                            Disposición de Autos / Flotilla
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Reservas sin empalmes con registro de kilometraje y gasolina en check-out y check-in.
                        </p>
                    </div>
                    <Button type="button" onClick={() => setReserveOpen(true)} className="shrink-0">
                        <Plus className="h-4 w-4" />
                        <span>Reservar Vehículo</span>
                    </Button>
                </div>

                {/* Vehicles strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {vehicles.map((v) => (
                        <Card key={v.id}>
                            <CardContent className="p-4 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="h-9 w-9 rounded-lg bg-navy-50 text-navy-900 border border-navy-100 flex items-center justify-center shrink-0">
                                        <Car className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-bold text-foreground text-sm truncate">{v.name}</p>
                                        <p className="text-xs text-muted-foreground truncate">
                                            {[v.brand, v.model, v.year].filter(Boolean).join(' ')}
                                        </p>
                                    </div>
                                </div>
                                <Badge variant="secondary" className="font-mono text-xs shrink-0">
                                    {v.plate}
                                </Badge>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Reservations */}
                <section className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Reservas ({reservations.length})
                    </h3>
                    {reservations.length === 0 ? (
                        <Card>
                            <CardContent className="p-10 text-center space-y-3">
                                <div className="mx-auto h-11 w-11 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                                    <Car className="h-5 w-5" />
                                </div>
                                <p className="text-sm font-semibold text-foreground">
                                    No hay reservas registradas
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-3">
                            {reservations.map((r) => (
                                <Card key={r.id}>
                                    <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                        <div className="space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge variant={STATUS_VARIANTS[r.status] ?? 'secondary'}>
                                                    {r.status_label}
                                                </Badge>
                                                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                                                    {r.starts_label} – {r.ends_label}
                                                </span>
                                            </div>
                                            <h4 className="font-bold text-foreground">
                                                {r.vehicle ? `${r.vehicle.name} (${r.vehicle.plate})` : 'Vehículo'} ·{' '}
                                                {r.purpose}
                                            </h4>
                                            <p className="text-sm text-muted-foreground">
                                                Responsable:{' '}
                                                <span className="font-medium text-foreground">{r.driver?.name}</span>
                                                {r.destination ? ` · Destino: ${r.destination}` : ''}
                                            </p>
                                            {(r.km_out !== null || r.km_in !== null) && (
                                                <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-3 tabular-nums">
                                                    {r.km_out !== null && (
                                                        <span className="inline-flex items-center gap-1">
                                                            <Gauge className="h-3.5 w-3.5" />
                                                            Salida: {r.km_out} km ({r.fuel_out}% gas)
                                                        </span>
                                                    )}
                                                    {r.km_in !== null && (
                                                        <span className="inline-flex items-center gap-1">
                                                            <Fuel className="h-3.5 w-3.5" />
                                                            Regreso: {r.km_in} km ({r.fuel_in}% gas)
                                                        </span>
                                                    )}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                                            {r.can_check_out && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="gold"
                                                    onClick={() => {
                                                        setCheckOutTarget(r);
                                                        checkOutForm.reset();
                                                    }}
                                                >
                                                    <LogOut className="h-3.5 w-3.5" />
                                                    <span>Check-out</span>
                                                </Button>
                                            )}
                                            {r.can_check_in && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    onClick={() => {
                                                        setCheckInTarget(r);
                                                        checkInForm.setData('km_in', r.km_out ? String(r.km_out) : '');
                                                    }}
                                                >
                                                    <LogIn className="h-3.5 w-3.5" />
                                                    <span>Check-in</span>
                                                </Button>
                                            )}
                                            {r.can_cancel && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    className="text-destructive border-red-200 hover:bg-red-50"
                                                    onClick={() =>
                                                        router.post(
                                                            `/flotilla/${r.id}/cancelar`,
                                                            {},
                                                            { preserveScroll: true }
                                                        )
                                                    }
                                                >
                                                    <XCircle className="h-3.5 w-3.5" />
                                                    <span>Cancelar</span>
                                                </Button>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </section>

                <Pagination meta={pagination} />
            </div>

            {/* Modal Reservar */}
            <Dialog open={reserveOpen} onOpenChange={setReserveOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Reservar Vehículo</DialogTitle>
                        <DialogDescription>
                            Selecciona vehículo, motivo y rango de fechas sin empalmes.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleReserveSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="fleet-vehicle">Vehículo</Label>
                            <select
                                id="fleet-vehicle"
                                value={reserveForm.data.vehicle_id}
                                onChange={(e) => reserveForm.setData('vehicle_id', e.target.value)}
                                className={selectClassName}
                            >
                                {vehicles.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.name} ({v.plate})
                                    </option>
                                ))}
                            </select>
                            {pageErrors.vehicle_id && (
                                <p className="text-xs text-destructive">{pageErrors.vehicle_id}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="fleet-purpose">Motivo</Label>
                            <Input
                                id="fleet-purpose"
                                type="text"
                                required
                                value={reserveForm.data.purpose}
                                onChange={(e) => reserveForm.setData('purpose', e.target.value)}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="fleet-dest">Destino (opcional)</Label>
                            <Input
                                id="fleet-dest"
                                type="text"
                                value={reserveForm.data.destination}
                                onChange={(e) => reserveForm.setData('destination', e.target.value)}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="fleet-start">Salida</Label>
                                <Input
                                    id="fleet-start"
                                    type="datetime-local"
                                    required
                                    value={reserveForm.data.starts_at}
                                    onChange={(e) => reserveForm.setData('starts_at', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="fleet-end">Regreso</Label>
                                <Input
                                    id="fleet-end"
                                    type="datetime-local"
                                    required
                                    value={reserveForm.data.ends_at}
                                    onChange={(e) => reserveForm.setData('ends_at', e.target.value)}
                                />
                            </div>
                        </div>
                        {pageErrors.ends_at && <p className="text-xs text-destructive">{pageErrors.ends_at}</p>}

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setReserveOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Reservar</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Check-out */}
            <Dialog open={!!checkOutTarget} onOpenChange={(open) => !open && setCheckOutTarget(null)}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Check-out (Entrega)</DialogTitle>
                        <DialogDescription>Registra el kilometraje y combustible de salida.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCheckOutSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="fleet-km-out">Kilometraje salida</Label>
                            <Input
                                id="fleet-km-out"
                                type="number"
                                min={0}
                                required
                                value={checkOutForm.data.km_out}
                                onChange={(e) => checkOutForm.setData('km_out', e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="fleet-fuel-out">Gasolina salida (%)</Label>
                            <Input
                                id="fleet-fuel-out"
                                type="number"
                                min={0}
                                max={100}
                                required
                                value={checkOutForm.data.fuel_out}
                                onChange={(e) => checkOutForm.setData('fuel_out', e.target.value)}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setCheckOutTarget(null)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Confirmar</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Check-in */}
            <Dialog open={!!checkInTarget} onOpenChange={(open) => !open && setCheckInTarget(null)}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Check-in (Devolución)</DialogTitle>
                        <DialogDescription>Registra el kilometraje y combustible al regresar.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCheckInSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="fleet-km-in">Kilometraje regreso</Label>
                            <Input
                                id="fleet-km-in"
                                type="number"
                                min={0}
                                required
                                value={checkInForm.data.km_in}
                                onChange={(e) => checkInForm.setData('km_in', e.target.value)}
                            />
                            {pageErrors.km_in && <p className="text-xs text-destructive">{pageErrors.km_in}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="fleet-fuel-in">Gasolina regreso (%)</Label>
                            <Input
                                id="fleet-fuel-in"
                                type="number"
                                min={0}
                                max={100}
                                required
                                value={checkInForm.data.fuel_in}
                                onChange={(e) => checkInForm.setData('fuel_in', e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="fleet-notes-in">Observaciones (opcional)</Label>
                            <Textarea
                                id="fleet-notes-in"
                                rows={2}
                                value={checkInForm.data.notes}
                                onChange={(e) => checkInForm.setData('notes', e.target.value)}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setCheckInTarget(null)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Registrar devolución</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
