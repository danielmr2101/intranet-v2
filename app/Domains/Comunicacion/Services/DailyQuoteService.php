<?php

namespace App\Domains\Comunicacion\Services;

use App\Domains\Comunicacion\Models\MotivationalQuote;
use Carbon\CarbonInterface;

class DailyQuoteService
{
    public function forToday(?CarbonInterface $date = null): ?MotivationalQuote
    {
        $targetDate = $date ?? now();

        $scheduled = MotivationalQuote::query()
            ->active()
            ->whereDate('scheduled_date', $targetDate->toDateString())
            ->orderByDesc('id')
            ->first();

        if ($scheduled !== null) {
            return $scheduled;
        }

        $pool = MotivationalQuote::query()
            ->active()
            ->orderBy('id')
            ->get();

        if ($pool->isEmpty()) {
            return null;
        }

        $index = $targetDate->dayOfYear % $pool->count();

        return $pool->values()->get($index);
    }
}
