<?php

namespace App\Domains\Core\Policies;

use App\Domains\Core\Models\Team;
use App\Models\User;

class TeamPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function view(User $user, Team $team): bool
    {
        return $user->is_active;
    }

    public function create(User $user): bool
    {
        return $user->is_active && $user->isHrOrAdmin();
    }

    public function update(User $user, Team $team): bool
    {
        return $user->is_active && $user->isHrOrAdmin();
    }

    public function delete(User $user, Team $team): bool
    {
        return $user->is_active && $user->isHrOrAdmin();
    }
}
