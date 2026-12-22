<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\Core\Models\Vehicle;
use App\Domains\OperacionesRRHH\Enums\VehicleReservationStatus;
use App\Domains\OperacionesRRHH\Models\VehicleReservation;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class CreateVehicleReservationAction
{
    /**
     * @param  array<string, mixed>  $data
     *
     * @throws ValidationException
     */
    public function execute(User $user, array $data): VehicleReservation
    {
        $vehicle = Vehicle::query()->findOrFail((int) $data['vehicle_id']);

        if (! $vehicle->is_active) {
            throw ValidationException::withMessages([
                'vehicle_id' => 'El vehículo seleccionado no está disponible en el catálogo.',
            ]);
        }

        $startsAt = Carbon::parse($data['starts_at']);
        $endsAt = Carbon::parse($data['ends_at']);

        $hasOverlap = VehicleReservation::query()
            ->active()
            ->where('vehicle_id', $vehicle->id)
            ->overlapping($startsAt, $endsAt)
            ->exists();

        if ($hasOverlap) {
            throw ValidationException::withMessages([
                'vehicle_id' => 'El vehículo seleccionado ya está reservado en ese horario.',
            ]);
        }

        return VehicleReservation::query()->create([
            'vehicle_id' => $vehicle->id,
            'user_id' => $user->id,
            'purpose' => $data['purpose'],
            'destination' => $data['destination'] ?? null,
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
            'status' => VehicleReservationStatus::Reserved,
        ]);
    }
}
