<?php

namespace App\Domains\Comunicacion\Policies;

use App\Domains\Comunicacion\Models\MotivationalQuote;
use App\Models\User;

class MotivationalQuotePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function create(User $user): bool
    {
        return $user->is_active && $user->isHrOrAdmin();
    }

    public function update(User $user, MotivationalQuote $quote): bool
    {
        return $user->is_active && $user->isHrOrAdmin();
    }

    public function delete(User $user, MotivationalQuote $quote): bool
    {
        return $user->is_active && $user->isHrOrAdmin();
    }
}
