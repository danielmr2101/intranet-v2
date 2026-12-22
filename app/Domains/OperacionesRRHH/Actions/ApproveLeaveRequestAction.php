<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\Core\Actions\RecordAuditAction;
use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Enums\LeaveType;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ApproveLeaveRequestAction
{
    /**
     * @throws ValidationException
     */
    public function execute(LeaveRequest $leaveRequest, User $reviewer): LeaveRequest
    {
        return DB::transaction(function () use ($leaveRequest, $reviewer): LeaveRequest {
            if ($leaveRequest->status === LeaveStatus::PendingLeader) {
                $leaveRequest->update([
                    'status' => LeaveStatus::PendingHr,
                    'leader_id' => $leaveRequest->leader_id ?? $reviewer->id,
                    'leader_reviewed_at' => now(),
                ]);

                User::query()
                    ->where('is_active', true)
                    ->whereIn('role', [UserRole::HrAdmin->value, UserRole::SuperAdmin->value])
                    ->whereKeyNot($leaveRequest->user_id)
                    ->get()
                    ->each(fn (User $hr) => $hr->notify(new IntranetNotification(
                        title: "Solicitud aprobada por Líder: {$leaveRequest->user->name}",
                        message: 'Pendiente de segunda aprobación por RRHH.',
                        category: 'hr',
                        actionUrl: '/vacaciones',
                    )));

                return $leaveRequest->fresh();
            }

            if ($leaveRequest->status === LeaveStatus::PendingHr) {
                $requester = $leaveRequest->user;

                if ($leaveRequest->type === LeaveType::Vacation && $requester->vacation_days_balance < $leaveRequest->days_count) {
                    throw ValidationException::withMessages([
                        'status' => 'El colaborador ya no cuenta con saldo suficiente de vacaciones.',
                    ]);
                }

                $leaveRequest->update([
                    'status' => LeaveStatus::Approved,
                    'hr_reviewer_id' => $reviewer->id,
                    'hr_reviewed_at' => now(),
                ]);

                if ($leaveRequest->type === LeaveType::Vacation) {
                    $requester->decrement('vacation_days_balance', $leaveRequest->days_count);
                }

                $requester->notify(new IntranetNotification(
                    title: 'Solicitud aprobada',
                    message: "Tu solicitud de {$leaveRequest->type->label()} ({$leaveRequest->days_count} día(s)) fue aprobada.",
                    category: 'hr',
                    actionUrl: '/vacaciones',
                ));

                app(RecordAuditAction::class)->execute(
                    actor: $reviewer,
                    action: 'leave.approved',
                    description: "Vacaciones/permiso aprobado para {$requester->name} ({$leaveRequest->days_count} días)",
                    auditable: $leaveRequest,
                );

                return $leaveRequest->fresh();
            }

            throw ValidationException::withMessages([
                'status' => 'Esta solicitud ya fue resuelta.',
            ]);
        });
    }
}
