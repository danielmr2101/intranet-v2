<?php

namespace App\Domains\Core\Policies;

use App\Domains\Core\Enums\UserRole;
use App\Models\User;

class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function view(User $user, User $model): bool
    {
        return $user->is_active;
    }

    public function create(User $user): bool
    {
        return $user->is_active && $user->isHrOrAdmin();
    }

    public function update(User $user, User $model): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($user->isHrOrAdmin()) {
            return true;
        }

        return $user->is($model);
    }

    public function updateRole(User $user, User $model): bool
    {
        return $user->is_active
            && $user->hasRole(UserRole::SuperAdmin)
            && ! $user->is($model);
    }

    public function delete(User $user, User $model): bool
    {
        return $user->is_active
            && $user->isSuperAdmin()
            && ! $user->is($model);
    }
}
