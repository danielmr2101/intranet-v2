<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\OperacionesRRHH\Enums\VehicleReservationStatus;
use App\Domains\OperacionesRRHH\Models\VehicleReservation;

class CancelVehicleReservationAction
{
    public function execute(VehicleReservation $reservation): VehicleReservation
    {
        $reservation->update([
            'status' => VehicleReservationStatus::Cancelled,
        ]);

        return $reservation->fresh();
    }
}
