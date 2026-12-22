<?php

namespace App\Domains\Clientes\Policies;

use App\Domains\Clientes\Models\Client;
use App\Domains\Core\Enums\UserRole;
use App\Models\User;

class ClientPolicy
{
    public function view(User $user, Client $client): bool
    {
        if ($user->isHrOrAdmin() || $user->role === UserRole::Reception) {
            return true;
        }

        if ($client->team_id === null) {
            return true;
        }

        return $user->team_id === $client->team_id
            || $user->ledTeams()->where('id', $client->team_id)->exists();
    }

    public function manage(User $user, Client $client): bool
    {
        if ($user->isHrOrAdmin() || $user->role === UserRole::Reception) {
            return true;
        }

        if ($client->team_id === null) {
            return $client->created_by === $user->id;
        }

        return $user->team_id === $client->team_id
            || $user->ledTeams()->where('id', $client->team_id)->exists();
    }

    public function delete(User $user, Client $client): bool
    {
        if ($user->isHrOrAdmin()) {
            return true;
        }

        if ($user->role === UserRole::TeamLead && $client->team_id !== null) {
            return $user->team_id === $client->team_id
                || $user->ledTeams()->where('id', $client->team_id)->exists();
        }

        return $client->created_by === $user->id;
    }
}
