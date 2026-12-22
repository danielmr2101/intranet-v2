<?php

namespace App\Domains\Agenda\Policies;

use App\Domains\Agenda\Models\Appointment;
use App\Domains\Core\Enums\UserRole;
use App\Models\User;

class AppointmentPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function view(User $user, Appointment $appointment): bool
    {
        return $user->is_active;
    }

    public function create(User $user): bool
    {
        return $user->is_active;
    }

    public function update(User $user, Appointment $appointment): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($user->hasRole(UserRole::SuperAdmin, UserRole::HrAdmin, UserRole::Reception)) {
            return true;
        }

        if ($user->hasRole(UserRole::TeamLead) && $user->team_id !== null && $user->team_id === $appointment->team_id) {
            return true;
        }

        return $user->id === $appointment->created_by || $user->id === $appointment->lawyer_id;
    }

    public function cancel(User $user, Appointment $appointment): bool
    {
        return $this->update($user, $appointment);
    }

    public function updateStatus(User $user, Appointment $appointment): bool
    {
        return $this->update($user, $appointment);
    }
}
