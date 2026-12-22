<?php

namespace App\Domains\Comunicacion\Services;

use App\Domains\Comunicacion\Enums\ChatChannelType;
use App\Domains\Comunicacion\Models\ChatChannel;
use App\Domains\Core\Models\Team;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class ChatChannelService
{
    public function ensureBaseChannels(): void
    {
        ChatChannel::query()->firstOrCreate(
            ['type' => ChatChannelType::General->value, 'team_id' => null],
            ['name' => 'General'],
        );

        $activeTeams = Team::query()->active()->get(['id', 'name']);
        foreach ($activeTeams as $team) {
            ChatChannel::query()->firstOrCreate(
                ['type' => ChatChannelType::Team->value, 'team_id' => $team->id],
                ['name' => $team->name],
            );
        }
    }

    /**
     * @return Collection<int, ChatChannel>
     */
    public function accessibleChannelsFor(User $user): Collection
    {
        $this->ensureBaseChannels();

        $query = ChatChannel::query()
            ->with([
                'team:id,name,color',
                'participants:id,name',
            ])
            ->where(function ($q) use ($user) {
                $q->where('type', ChatChannelType::General->value);

                if ($user->isHrOrAdmin()) {
                    $q->orWhere('type', ChatChannelType::Team->value);
                } elseif ($user->team_id !== null) {
                    $q->orWhere(function ($teamQ) use ($user) {
                        $teamQ->where('type', ChatChannelType::Team->value)
                            ->where('team_id', $user->team_id);
                    });
                }

                $q->orWhere(function ($dmQ) use ($user) {
                    $dmQ->where('type', ChatChannelType::Direct->value)
                        ->whereHas('participants', fn ($p) => $p->where('user_id', $user->id));
                });
            })
            ->orderByRaw("CASE type WHEN 'general' THEN 0 WHEN 'team' THEN 1 ELSE 2 END")
            ->orderBy('name');

        return $query->get();
    }

    public function findOrCreateDirectChannel(User $user, User $recipient): ChatChannel
    {
        $existing = ChatChannel::query()
            ->where('type', ChatChannelType::Direct->value)
            ->whereHas('participants', fn ($q) => $q->where('user_id', $user->id))
            ->whereHas('participants', fn ($q) => $q->where('user_id', $recipient->id))
            ->first();

        if ($existing !== null) {
            return $existing;
        }

        return DB::transaction(function () use ($user, $recipient): ChatChannel {
            $channel = ChatChannel::query()->create([
                'name' => "{$user->name} · {$recipient->name}",
                'type' => ChatChannelType::Direct,
                'created_by' => $user->id,
            ]);

            $channel->participants()->sync([$user->id, $recipient->id]);

            return $channel;
        });
    }

    public function markChannelAsRead(ChatChannel $channel, User $user): void
    {
        DB::table('chat_channel_participants')->updateOrInsert(
            ['channel_id' => $channel->id, 'user_id' => $user->id],
            ['last_read_at' => now(), 'updated_at' => now(), 'created_at' => now()],
        );
    }
}
