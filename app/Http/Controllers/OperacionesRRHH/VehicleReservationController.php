<?php

namespace App\Http\Controllers\OperacionesRRHH;

use App\Domains\Core\Models\Vehicle;
use App\Domains\Core\Support\PaginationPayload;
use App\Domains\OperacionesRRHH\Actions\CancelVehicleReservationAction;
use App\Domains\OperacionesRRHH\Actions\CheckInVehicleAction;
use App\Domains\OperacionesRRHH\Actions\CheckOutVehicleAction;
use App\Domains\OperacionesRRHH\Actions\CreateVehicleReservationAction;
use App\Domains\OperacionesRRHH\Models\VehicleReservation;
use App\Domains\OperacionesRRHH\Requests\StoreVehicleReservationRequest;
use App\Domains\OperacionesRRHH\Requests\VehicleCheckInRequest;
use App\Domains\OperacionesRRHH\Requests\VehicleCheckOutRequest;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class VehicleReservationController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $paginator = VehicleReservation::query()
            ->with(['vehicle:id,name,plate,brand,model', 'user:id,name'])
            ->latest('starts_at')
            ->paginate(15)
            ->withQueryString();

        $reservations = $paginator->getCollection()
            ->map(fn (VehicleReservation $r): array => [
                'id' => $r->id,
                'purpose' => $r->purpose,
                'destination' => $r->destination,
                'starts_label' => $r->starts_at?->format('d/m/Y H:i'),
                'ends_label' => $r->ends_at?->format('d/m/Y H:i'),
                'status' => $r->status->value,
                'status_label' => $r->status->label(),
                'km_out' => $r->km_out,
                'fuel_out' => $r->fuel_out,
                'km_in' => $r->km_in,
                'fuel_in' => $r->fuel_in,
                'notes' => $r->notes,
                'vehicle' => $r->vehicle ? [
                    'id' => $r->vehicle->id,
                    'name' => $r->vehicle->name,
                    'plate' => $r->vehicle->plate,
                ] : null,
                'driver' => $r->user ? [
                    'id' => $r->user->id,
                    'name' => $r->user->name,
                ] : null,
                'can_check_out' => $user->can('checkOut', $r),
                'can_check_in' => $user->can('checkIn', $r),
                'can_cancel' => $user->can('cancel', $r),
            ]);

        return Inertia::render('OperacionesRRHH/Fleet/Index', [
            'vehicles' => Vehicle::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'plate', 'brand', 'model', 'year']),
            'reservations' => $reservations,
            'pagination' => PaginationPayload::from($paginator),
        ]);
    }

    public function store(StoreVehicleReservationRequest $request, CreateVehicleReservationAction $action): RedirectResponse
    {
        $action->execute($request->user(), $request->validated());

        return back()->with('success', 'Reserva de vehículo registrada.');
    }

    public function checkOut(
        VehicleCheckOutRequest $request,
        VehicleReservation $reservation,
        CheckOutVehicleAction $action,
    ): RedirectResponse {
        $action->execute($reservation, $request->integer('km_out'), $request->integer('fuel_out'));

        return back()->with('success', 'Check-out de vehículo registrado.');
    }

    public function checkIn(
        VehicleCheckInRequest $request,
        VehicleReservation $reservation,
        CheckInVehicleAction $action,
    ): RedirectResponse {
        $action->execute(
            $reservation,
            $request->integer('km_in'),
            $request->integer('fuel_in'),
            $request->string('notes')->toString() ?: null,
        );

        return back()->with('success', 'Check-in de vehículo registrado.');
    }

    public function cancel(VehicleReservation $reservation, CancelVehicleReservationAction $action): RedirectResponse
    {
        Gate::authorize('cancel', $reservation);

        $action->execute($reservation);

        return back()->with('success', 'Reserva cancelada.');
    }
}
