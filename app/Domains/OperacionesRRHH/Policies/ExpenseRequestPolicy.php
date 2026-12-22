<?php

namespace App\Domains\OperacionesRRHH\Policies;

use App\Domains\Core\Enums\UserRole;
use App\Domains\OperacionesRRHH\Enums\ExpenseStatus;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use App\Models\User;

class ExpenseRequestPolicy
{
    public function view(User $user, ExpenseRequest $expense): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($user->id === $expense->user_id || $user->isHrOrAdmin()) {
            return true;
        }

        if ($user->hasRole(UserRole::TeamLead)) {
            return $expense->leader_id === $user->id
                || ($user->team_id !== null && $user->team_id === $expense->user?->team_id);
        }

        return $expense->leader_id === $user->id;
    }

    public function approveLeader(User $user, ExpenseRequest $expense): bool
    {
        if (! $user->is_active || $expense->status !== ExpenseStatus::PendingLeader) {
            return false;
        }

        if ($user->id === $expense->user_id) {
            return false;
        }

        if ($user->isHrOrAdmin()) {
            return true;
        }

        if ($user->hasRole(UserRole::TeamLead)) {
            return $expense->leader_id === $user->id
                || ($user->team_id !== null && $user->team_id === $expense->user?->team_id);
        }

        return $expense->leader_id === $user->id;
    }

    public function approveHr(User $user, ExpenseRequest $expense): bool
    {
        return $user->is_active
            && $expense->status === ExpenseStatus::PendingHr
            && $user->isHrOrAdmin()
            && $user->id !== $expense->user_id;
    }

    public function reject(User $user, ExpenseRequest $expense): bool
    {
        if ($expense->status === ExpenseStatus::PendingLeader) {
            return $this->approveLeader($user, $expense);
        }

        if ($expense->status === ExpenseStatus::PendingHr) {
            return $this->approveHr($user, $expense);
        }

        return false;
    }

    public function uploadReceipt(User $user, ExpenseRequest $expense): bool
    {
        return $user->is_active
            && $user->id === $expense->user_id
            && in_array($expense->status, [ExpenseStatus::Approved, ExpenseStatus::InVerification], true);
    }

    public function settle(User $user, ExpenseRequest $expense): bool
    {
        return $user->is_active
            && $user->isHrOrAdmin()
            && in_array($expense->status, [ExpenseStatus::Approved, ExpenseStatus::InVerification], true);
    }
}
