<?php

namespace App\Domains\Comunicacion\Policies;

use App\Domains\Comunicacion\Enums\ChatChannelType;
use App\Domains\Comunicacion\Models\ChatChannel;
use App\Models\User;

class ChatChannelPolicy
{
    public function view(User $user, ChatChannel $channel): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($channel->type === ChatChannelType::General) {
            return true;
        }

        if ($channel->type === ChatChannelType::Team) {
            return $user->isHrOrAdmin()
                || ($user->team_id !== null && $user->team_id === $channel->team_id);
        }

        return $channel->participants()->where('user_id', $user->id)->exists();
    }

    public function sendMessage(User $user, ChatChannel $channel): bool
    {
        return $this->view($user, $channel);
    }
}
