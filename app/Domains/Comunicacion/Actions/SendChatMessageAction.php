<?php

namespace App\Domains\Comunicacion\Actions;

use App\Domains\Comunicacion\Events\MessageSent;
use App\Domains\Comunicacion\Models\ChatChannel;
use App\Domains\Comunicacion\Models\ChatMessage;
use App\Domains\Comunicacion\Services\ChatChannelService;
use App\Models\User;

class SendChatMessageAction
{
    public function __construct(
        private readonly ChatChannelService $channelService,
    ) {}

    public function execute(ChatChannel $channel, User $sender, string $body): ChatMessage
    {
        $message = ChatMessage::query()->create([
            'channel_id' => $channel->id,
            'user_id' => $sender->id,
            'body' => trim($body),
        ]);

        $message->load('sender:id,name');
        $this->channelService->markChannelAsRead($channel, $sender);

        MessageSent::dispatch($message);

        return $message;
    }
}
