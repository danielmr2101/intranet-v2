<?php

namespace App\Http\Controllers\Comunicacion;

use App\Domains\Comunicacion\Actions\SendChatMessageAction;
use App\Domains\Comunicacion\Enums\ChatChannelType;
use App\Domains\Comunicacion\Models\ChatChannel;
use App\Domains\Comunicacion\Models\ChatMessage;
use App\Domains\Comunicacion\Requests\SendChatMessageRequest;
use App\Domains\Comunicacion\Requests\StartDirectChatRequest;
use App\Domains\Comunicacion\Services\ChatChannelService;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ChatController extends Controller
{
    public function index(Request $request, ChatChannelService $channelService): Response
    {
        $state = $this->buildChatState(
            $request->user(),
            $channelService,
            $request->integer('channel') ?: null,
        );

        return Inertia::render('Comunicacion/Chat/Index', $state);
    }

    public function widgetSummary(Request $request, ChatChannelService $channelService): JsonResponse
    {
        $state = $this->buildChatState(
            $request->user(),
            $channelService,
            $request->integer('channel') ?: null,
        );

        return response()->json($state);
    }

    public function storeMessage(
        SendChatMessageRequest $request,
        ChatChannel $channel,
        SendChatMessageAction $action,
    ): RedirectResponse|JsonResponse {
        $message = $action->execute($channel, $request->user(), $request->string('body')->toString());

        if ($request->expectsJson()) {
            return response()->json([
                'message' => [
                    'id' => $message->id,
                    'channel_id' => $message->channel_id,
                    'body' => $message->body,
                    'is_mine' => true,
                    'sender' => [
                        'id' => $message->sender->id,
                        'name' => $message->sender->name,
                    ],
                    'created_at' => $message->created_at?->format('H:i'),
                ],
            ], 201);
        }

        return redirect()->route('chat.index', ['channel' => $channel->id]);
    }

    public function startDirect(
        StartDirectChatRequest $request,
        ChatChannelService $channelService,
    ): RedirectResponse|JsonResponse {
        $recipient = User::query()->findOrFail($request->integer('recipient_id'));
        $channel = $channelService->findOrCreateDirectChannel($request->user(), $recipient);

        if ($request->expectsJson()) {
            return response()->json(
                $this->buildChatState($request->user(), $channelService, $channel->id),
            );
        }

        return redirect()->route('chat.index', ['channel' => $channel->id]);
    }

    /**
     * @return array<string, mixed>
     */
    private function buildChatState(User $user, ChatChannelService $channelService, ?int $requestedChannelId): array
    {
        $channels = $channelService->accessibleChannelsFor($user);

        /** @var ChatChannel|null $activeChannel */
        $activeChannel = $requestedChannelId
            ? $channels->firstWhere('id', $requestedChannelId)
            : $channels->first();

        if ($activeChannel === null && $requestedChannelId) {
            $target = ChatChannel::query()->findOrFail($requestedChannelId);
            Gate::authorize('view', $target);
            $activeChannel = $target;
        }

        $messages = collect();
        if ($activeChannel !== null) {
            $channelService->markChannelAsRead($activeChannel, $user);

            $messages = $activeChannel->messages()
                ->with('sender:id,name')
                ->latest()
                ->limit(80)
                ->get()
                ->reverse()
                ->values()
                ->map(fn (ChatMessage $m): array => [
                    'id' => $m->id,
                    'channel_id' => $m->channel_id,
                    'body' => $m->body,
                    'is_mine' => $m->user_id === $user->id,
                    'sender' => [
                        'id' => $m->sender->id,
                        'name' => $m->sender->name,
                    ],
                    'created_at' => $m->created_at?->format('H:i'),
                ]);
        }

        $formattedChannels = $channels->map(function (ChatChannel $c) use ($user): array {
            $displayName = $c->name;
            $otherUserId = null;

            if ($c->type === ChatChannelType::Direct) {
                $other = $c->participants->firstWhere('id', '!=', $user->id);
                $displayName = $other?->name ?? $c->name;
                $otherUserId = $other?->id;
            }

            return [
                'id' => $c->id,
                'name' => $displayName,
                'type' => $c->type->value,
                'type_label' => $c->type->label(),
                'team_color' => $c->team?->color,
                'other_user_id' => $otherUserId,
            ];
        })->values();

        return [
            'channels' => $formattedChannels,
            'activeChannel' => $activeChannel ? $formattedChannels->firstWhere('id', $activeChannel->id) : null,
            'messages' => $messages,
            'users' => User::query()
                ->where('is_active', true)
                ->whereKeyNot($user->id)
                ->orderBy('name')
                ->get(['id', 'name', 'role'])
                ->map(fn (User $u): array => [
                    'id' => $u->id,
                    'name' => $u->name,
                    'role_label' => $u->role->label(),
                ]),
        ];
    }
}
