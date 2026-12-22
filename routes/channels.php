<?php

use App\Domains\Comunicacion\Models\ChatChannel;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function (User $user, int|string $id): bool {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('chat.{channelId}', function (User $user, int|string $channelId): bool {
    $channel = ChatChannel::query()->find((int) $channelId);

    if ($channel === null) {
        return false;
    }

    return $user->can('view', $channel);
});

Broadcast::channel('intranet', function (User $user): array|bool {
    if (! $user->is_active) {
        return false;
    }

    return [
        'id' => $user->id,
        'name' => $user->name,
        'role_label' => $user->role->label(),
    ];
});
