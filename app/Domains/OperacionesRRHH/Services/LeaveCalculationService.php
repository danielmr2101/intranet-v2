<?php

namespace App\Domains\OperacionesRRHH\Services;

use App\Domains\Core\Models\Holiday;
use Carbon\CarbonInterface;
use Carbon\CarbonPeriod;

class LeaveCalculationService
{
    public function businessDays(CarbonInterface $startDate, CarbonInterface $endDate): int
    {
        $holidays = Holiday::query()
            ->whereBetween('date', [$startDate->toDateString(), $endDate->toDateString()])
            ->pluck('date')
            ->map(fn ($d) => $d instanceof CarbonInterface ? $d->toDateString() : substr((string) $d, 0, 10))
            ->flip();

        $count = 0;
        foreach (CarbonPeriod::create($startDate->copy()->startOfDay(), $endDate->copy()->startOfDay()) as $day) {
            if ($day->isWeekend()) {
                continue;
            }
            if ($holidays->has($day->toDateString())) {
                continue;
            }
            $count++;
        }

        return $count;
    }
}
