<?php

namespace App\Domains\OperacionesRRHH\Policies;

use App\Domains\OperacionesRRHH\Enums\VehicleReservationStatus;
use App\Domains\OperacionesRRHH\Models\VehicleReservation;
use App\Models\User;

class VehicleReservationPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function create(User $user): bool
    {
        return $user->is_active;
    }

    public function checkOut(User $user, VehicleReservation $reservation): bool
    {
        return $user->is_active
            && $reservation->status === VehicleReservationStatus::Reserved
            && ($user->isHrOrAdmin() || $user->id === $reservation->user_id);
    }

    public function checkIn(User $user, VehicleReservation $reservation): bool
    {
        return $user->is_active
            && $reservation->status === VehicleReservationStatus::CheckedOut
            && ($user->isHrOrAdmin() || $user->id === $reservation->user_id);
    }

    public function cancel(User $user, VehicleReservation $reservation): bool
    {
        return $user->is_active
            && $reservation->status === VehicleReservationStatus::Reserved
            && ($user->isHrOrAdmin() || $user->id === $reservation->user_id);
    }
}
