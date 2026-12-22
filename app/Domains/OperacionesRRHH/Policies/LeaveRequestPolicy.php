<?php

namespace App\Domains\OperacionesRRHH\Policies;

use App\Domains\Core\Enums\UserRole;
use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Models\User;

class LeaveRequestPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function create(User $user): bool
    {
        return $user->is_active;
    }

    public function approveLeader(User $user, LeaveRequest $leaveRequest): bool
    {
        if (! $user->is_active || $leaveRequest->status !== LeaveStatus::PendingLeader) {
            return false;
        }

        if ($user->id === $leaveRequest->user_id) {
            return false;
        }

        if ($user->isHrOrAdmin()) {
            return true;
        }

        if ($user->hasRole(UserRole::TeamLead)) {
            return $leaveRequest->leader_id === $user->id
                || ($user->team_id !== null && $user->team_id === $leaveRequest->user?->team_id);
        }

        return $leaveRequest->leader_id === $user->id;
    }

    public function approveHr(User $user, LeaveRequest $leaveRequest): bool
    {
        return $user->is_active
            && $leaveRequest->status === LeaveStatus::PendingHr
            && $user->isHrOrAdmin()
            && $user->id !== $leaveRequest->user_id;
    }

    public function reject(User $user, LeaveRequest $leaveRequest): bool
    {
        if ($leaveRequest->status === LeaveStatus::PendingLeader) {
            return $this->approveLeader($user, $leaveRequest);
        }

        if ($leaveRequest->status === LeaveStatus::PendingHr) {
            return $this->approveHr($user, $leaveRequest);
        }

        return false;
    }
}
