<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Models\User;

class RejectLeaveRequestAction
{
    public function execute(LeaveRequest $leaveRequest, User $reviewer, string $reason): LeaveRequest
    {
        $wasLeaderStage = $leaveRequest->status === LeaveStatus::PendingLeader;

        $leaveRequest->update([
            'status' => LeaveStatus::Rejected,
            'rejection_reason' => trim($reason),
            'leader_reviewed_at' => $wasLeaderStage ? now() : $leaveRequest->leader_reviewed_at,
            'hr_reviewer_id' => $wasLeaderStage ? $leaveRequest->hr_reviewer_id : $reviewer->id,
            'hr_reviewed_at' => $wasLeaderStage ? $leaveRequest->hr_reviewed_at : now(),
        ]);

        $leaveRequest->user->notify(new IntranetNotification(
            title: 'Solicitud rechazada',
            message: "Tu solicitud de {$leaveRequest->type->label()} fue rechazada: {$reason}",
            category: 'hr',
            actionUrl: '/vacaciones',
        ));

        return $leaveRequest->fresh();
    }
}
