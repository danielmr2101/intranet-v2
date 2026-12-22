<?php

namespace App\Domains\Comunicacion\Actions;

use App\Domains\Comunicacion\Models\MotivationalQuote;
use App\Models\User;

class SaveQuoteAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(array $data, User $actor, ?MotivationalQuote $quote = null): MotivationalQuote
    {
        $attributes = [
            'quote' => $data['quote'],
            'author' => $data['author'] ?? null,
            'scheduled_date' => $data['scheduled_date'] ?? null,
            'is_active' => $data['is_active'] ?? true,
        ];

        if ($quote !== null) {
            $quote->update($attributes);

            return $quote->fresh();
        }

        return MotivationalQuote::query()->create([
            ...$attributes,
            'created_by' => $actor->id,
        ]);
    }
}
