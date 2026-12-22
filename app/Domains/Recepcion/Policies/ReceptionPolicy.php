<?php

namespace App\Domains\Recepcion\Policies;

use App\Domains\Core\Enums\UserRole;
use App\Domains\Recepcion\Models\IncomingCall;
use App\Models\User;

class ReceptionPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function manage(User $user): bool
    {
        return $user->is_active && $user->hasRole(
            UserRole::SuperAdmin,
            UserRole::HrAdmin,
            UserRole::Reception,
        );
    }

    public function updateStatus(User $user, IncomingCall $call): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($this->manage($user)) {
            return true;
        }

        return $user->id === $call->assigned_to;
    }
}
