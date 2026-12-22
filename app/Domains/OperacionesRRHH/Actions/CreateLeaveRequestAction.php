<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Enums\LeaveType;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Domains\OperacionesRRHH\Services\LeaveCalculationService;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class CreateLeaveRequestAction
{
    public function __construct(
        private readonly LeaveCalculationService $calculationService,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws ValidationException
     */
    public function execute(User $user, array $data): LeaveRequest
    {
        $startDate = Carbon::parse($data['start_date'])->startOfDay();
        $endDate = Carbon::parse($data['end_date'])->startOfDay();
        $type = LeaveType::from($data['type']);

        $daysCount = $this->calculationService->businessDays($startDate, $endDate);
        if ($daysCount < 1) {
            throw ValidationException::withMessages([
                'start_date' => 'El rango seleccionado no contiene días hábiles.',
            ]);
        }

        // Check overlapping active requests for the same user.
        $hasOverlap = LeaveRequest::query()
            ->where('user_id', $user->id)
            ->whereIn('status', LeaveStatus::activeValues())
            ->whereDate('start_date', '<=', $endDate->toDateString())
            ->whereDate('end_date', '>=', $startDate->toDateString())
            ->exists();

        if ($hasOverlap) {
            throw ValidationException::withMessages([
                'start_date' => 'Ya tienes una solicitud activa o aprobada que se traslapa con esas fechas.',
            ]);
        }

        if ($type === LeaveType::Vacation) {
            $reservedDays = (int) LeaveRequest::query()
                ->where('user_id', $user->id)
                ->where('type', LeaveType::Vacation->value)
                ->whereIn('status', [LeaveStatus::PendingLeader->value, LeaveStatus::PendingHr->value])
                ->sum('days_count');

            $availableBalance = $user->vacation_days_balance - $reservedDays;
            if ($daysCount > $availableBalance) {
                throw ValidationException::withMessages([
                    'start_date' => "Saldo insuficiente: solicitas {$daysCount} día(s) y dispones de {$availableBalance} día(s).",
                ]);
            }
        }

        $leaderId = $this->resolveLeaderId($user);
        $initialStatus = $leaderId !== null ? LeaveStatus::PendingLeader : LeaveStatus::PendingHr;

        $leaveRequest = LeaveRequest::query()->create([
            'user_id' => $user->id,
            'type' => $type,
            'start_date' => $startDate->toDateString(),
            'end_date' => $endDate->toDateString(),
            'days_count' => $daysCount,
            'reason' => $data['reason'] ?? null,
            'status' => $initialStatus,
            'leader_id' => $leaderId,
        ]);

        if ($leaderId !== null) {
            User::query()->find($leaderId)?->notify(new IntranetNotification(
                title: "Solicitud de {$type->label()}: {$user->name}",
                message: "Del {$startDate->format('d/m/Y')} al {$endDate->format('d/m/Y')} ({$daysCount} día(s) hábil(es)).",
                category: 'hr',
                actionUrl: '/vacaciones',
            ));
        } else {
            User::query()
                ->where('is_active', true)
                ->whereIn('role', [UserRole::HrAdmin->value, UserRole::SuperAdmin->value])
                ->whereKeyNot($user->id)
                ->get()
                ->each(fn (User $hr) => $hr->notify(new IntranetNotification(
                    title: "Solicitud pendiente RRHH: {$user->name}",
                    message: "Del {$startDate->format('d/m/Y')} al {$endDate->format('d/m/Y')} ({$daysCount} día(s)).",
                    category: 'hr',
                    actionUrl: '/vacaciones',
                )));
        }

        return $leaveRequest->fresh(['user', 'leader']);
    }

    private function resolveLeaderId(User $user): ?int
    {
        if ($user->isHrOrAdmin()) {
            return null;
        }

        if ($user->manager_id !== null && $user->manager_id !== $user->id) {
            return $user->manager_id;
        }

        $teamLeadId = $user->team?->lead_id;
        if ($teamLeadId !== null && $teamLeadId !== $user->id) {
            return $teamLeadId;
        }

        return null;
    }
}
