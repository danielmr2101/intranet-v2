<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\OperacionesRRHH\Enums\VehicleReservationStatus;
use App\Domains\OperacionesRRHH\Models\VehicleReservation;
use Illuminate\Validation\ValidationException;

class CheckInVehicleAction
{
    /**
     * @throws ValidationException
     */
    public function execute(
        VehicleReservation $reservation,
        int $kmIn,
        int $fuelIn,
        ?string $notes = null,
    ): VehicleReservation {
        if ($reservation->km_out !== null && $kmIn < $reservation->km_out) {
            throw ValidationException::withMessages([
                'km_in' => "El kilometraje de regreso no puede ser menor al de salida ({$reservation->km_out} km).",
            ]);
        }

        $reservation->update([
            'status' => VehicleReservationStatus::Completed,
            'km_in' => $kmIn,
            'fuel_in' => $fuelIn,
            'checked_in_at' => now(),
            'notes' => $notes,
        ]);

        return $reservation->fresh();
    }
}
