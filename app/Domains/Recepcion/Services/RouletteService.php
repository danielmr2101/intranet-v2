<?php

namespace App\Domains\Recepcion\Services;

use App\Domains\Agenda\Models\Appointment;
use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Domains\Recepcion\Enums\CallStatus;
use App\Domains\Recepcion\Models\IncomingCall;
use App\Domains\Recepcion\Models\RouletteLog;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class RouletteService
{
    /**
     * Evaluate active lawyers ordered by availability, active call load, and Round-Robin fairness.
     *
     * @return Collection<int, array{user: User, available: bool, active_load: int, last_assigned_at: int}>
     */
    public function candidates(?int $teamId = null): Collection
    {
        $now = now();

        $lawyers = User::query()
            ->where('is_active', true)
            ->whereIn('role', [UserRole::TeamLead->value, UserRole::Collaborator->value])
            ->when($teamId !== null, fn ($q) => $q->where('team_id', $teamId))
            ->with('team:id,name,color')
            ->orderBy('id')
            ->get();

        if ($lawyers->isEmpty()) {
            return collect();
        }

        $lawyerIds = $lawyers->pluck('id')->all();

        // Busy if currently in an active overlapping appointment or on approved leave today.
        $busyLawyerIds = Appointment::query()
            ->active()
            ->overlapping($now, $now->copy()->addMinute())
            ->whereIn('lawyer_id', $lawyerIds)
            ->pluck('lawyer_id')
            ->merge(
                LeaveRequest::query()
                    ->approved()
                    ->whereIn('user_id', $lawyerIds)
                    ->whereDate('start_date', '<=', $now->toDateString())
                    ->whereDate('end_date', '>=', $now->toDateString())
                    ->pluck('user_id'),
            )
            ->unique()
            ->flip();

        // Active call load per lawyer.
        $activeLoads = IncomingCall::query()
            ->whereIn('assigned_to', $lawyerIds)
            ->whereIn('status', CallStatus::activeValues())
            ->selectRaw('assigned_to, COUNT(*) as total')
            ->groupBy('assigned_to')
            ->pluck('total', 'assigned_to');

        // Most recent roulette assignment timestamp per lawyer.
        $lastAssigned = RouletteLog::query()
            ->whereIn('user_id', $lawyerIds)
            ->selectRaw('user_id, MAX(assigned_at) as last_at')
            ->groupBy('user_id')
            ->pluck('last_at', 'user_id');

        return $lawyers
            ->map(function (User $lawyer) use ($busyLawyerIds, $activeLoads, $lastAssigned): array {
                $lastAtRaw = $lastAssigned->get($lawyer->id);
                $lastAtTimestamp = $lastAtRaw ? strtotime((string) $lastAtRaw) : 0;

                return [
                    'user' => $lawyer,
                    'available' => ! $busyLawyerIds->has($lawyer->id),
                    'active_load' => (int) ($activeLoads->get($lawyer->id) ?? 0),
                    'last_assigned_at' => $lastAtTimestamp,
                ];
            })
            ->sort(function (array $a, array $b): int {
                if ($a['available'] !== $b['available']) {
                    return $a['available'] ? -1 : 1;
                }

                if ($a['active_load'] !== $b['active_load']) {
                    return $a['active_load'] <=> $b['active_load'];
                }

                if ($a['last_assigned_at'] !== $b['last_assigned_at']) {
                    return $a['last_assigned_at'] <=> $b['last_assigned_at'];
                }

                return $a['user']->id <=> $b['user']->id;
            })
            ->values();
    }

    public function assignCall(IncomingCall $call, ?int $teamId = null): ?User
    {
        return DB::transaction(function () use ($call, $teamId): ?User {
            $picked = $this->candidates($teamId ?? $call->team_id)->first();

            if ($picked === null) {
                return null;
            }

            /** @var User $lawyer */
            $lawyer = $picked['user'];

            $call->update([
                'assigned_to' => $lawyer->id,
                'assigned_via_roulette' => true,
            ]);

            RouletteLog::query()->create([
                'user_id' => $lawyer->id,
                'team_id' => $teamId ?? $call->team_id ?? $lawyer->team_id,
                'incoming_call_id' => $call->id,
                'was_available' => $picked['available'],
                'load_at_assignment' => $picked['active_load'],
                'assigned_at' => now(),
            ]);

            $lawyer->notify(new IntranetNotification(
                title: "Llamada asignada: {$call->caller_name}",
                message: "Asunto: {$call->subject}",
                category: 'reception',
                actionUrl: '/recepcion',
            ));

            return $lawyer;
        });
    }
}
