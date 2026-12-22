<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\OperacionesRRHH\Enums\ExpenseStatus;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use App\Models\User;

class RejectExpenseRequestAction
{
    public function execute(ExpenseRequest $expense, User $reviewer, string $reason): ExpenseRequest
    {
        $wasLeaderStage = $expense->status === ExpenseStatus::PendingLeader;

        $expense->update([
            'status' => ExpenseStatus::Rejected,
            'rejection_reason' => trim($reason),
            'leader_reviewed_at' => $wasLeaderStage ? now() : $expense->leader_reviewed_at,
            'hr_reviewer_id' => $wasLeaderStage ? $expense->hr_reviewer_id : $reviewer->id,
            'hr_reviewed_at' => $wasLeaderStage ? $expense->hr_reviewed_at : now(),
        ]);

        $expense->user->notify(new IntranetNotification(
            title: 'Viáticos rechazados',
            message: "{$expense->title}: {$reason}",
            category: 'hr',
            actionUrl: '/viaticos',
        ));

        return $expense->fresh();
    }
}
