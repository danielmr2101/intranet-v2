<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\OperacionesRRHH\Enums\VehicleReservationStatus;
use App\Domains\OperacionesRRHH\Models\VehicleReservation;

class CheckOutVehicleAction
{
    public function execute(VehicleReservation $reservation, int $kmOut, int $fuelOut): VehicleReservation
    {
        $reservation->update([
            'status' => VehicleReservationStatus::CheckedOut,
            'km_out' => $kmOut,
            'fuel_out' => $fuelOut,
            'checked_out_at' => now(),
        ]);

        return $reservation->fresh();
    }
}
