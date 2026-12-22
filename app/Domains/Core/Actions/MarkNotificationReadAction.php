<?php

namespace App\Domains\Core\Actions;

use App\Models\User;
use Illuminate\Notifications\DatabaseNotification;

class MarkNotificationReadAction
{
    public function markOne(User $user, string $notificationId): void
    {
        /** @var DatabaseNotification $notification */
        $notification = $user->notifications()->findOrFail($notificationId);
        $notification->markAsRead();
    }

    public function markAll(User $user): void
    {
        $user->unreadNotifications()->update(['read_at' => now()]);
    }
}
