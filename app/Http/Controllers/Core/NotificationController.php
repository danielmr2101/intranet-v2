<?php

namespace App\Http\Controllers\Core;

use App\Domains\Core\Actions\MarkNotificationReadAction;
use App\Domains\Core\Support\PaginationPayload;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $paginator = $request->user()
            ->notifications()
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $notifications = $paginator->getCollection()
            ->map(fn (DatabaseNotification $n): array => [
                'id' => $n->id,
                'title' => (string) ($n->data['title'] ?? 'Notificación'),
                'message' => (string) ($n->data['message'] ?? ''),
                'category' => (string) ($n->data['category'] ?? 'system'),
                'action_url' => $n->data['action_url'] ?? null,
                'read_at' => $n->read_at?->toIso8601String(),
                'created_at' => $n->created_at?->diffForHumans(),
            ]);

        return Inertia::render('Core/Notifications/Index', [
            'items' => $notifications,
            'pagination' => PaginationPayload::from($paginator),
        ]);
    }

    public function markAsRead(
        Request $request,
        string $notification,
        MarkNotificationReadAction $action,
    ): RedirectResponse {
        $action->markOne($request->user(), $notification);

        return back();
    }

    public function markAllAsRead(Request $request, MarkNotificationReadAction $action): RedirectResponse
    {
        $action->markAll($request->user());

        return back()->with('success', 'Todas las notificaciones se marcaron como leídas.');
    }
}
