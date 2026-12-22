<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\OperacionesRRHH\Enums\ExpenseStatus;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class ApproveExpenseRequestAction
{
    /**
     * @throws ValidationException
     */
    public function execute(ExpenseRequest $expense, User $reviewer): ExpenseRequest
    {
        if ($expense->status === ExpenseStatus::PendingLeader) {
            $expense->update([
                'status' => ExpenseStatus::PendingHr,
                'leader_id' => $expense->leader_id ?? $reviewer->id,
                'leader_reviewed_at' => now(),
            ]);

            User::query()
                ->where('is_active', true)
                ->whereIn('role', [UserRole::HrAdmin->value, UserRole::SuperAdmin->value])
                ->whereKeyNot($expense->user_id)
                ->get()
                ->each(fn (User $hr) => $hr->notify(new IntranetNotification(
                    title: "Viáticos aprobados por Líder: {$expense->user->name}",
                    message: "{$expense->title} — pendiente de autorización RRHH.",
                    category: 'hr',
                    actionUrl: '/viaticos',
                )));

            return $expense->fresh();
        }

        if ($expense->status === ExpenseStatus::PendingHr) {
            $expense->update([
                'status' => ExpenseStatus::Approved,
                'approved_amount' => $expense->requested_amount,
                'hr_reviewer_id' => $reviewer->id,
                'hr_reviewed_at' => now(),
            ]);

            $expense->user->notify(new IntranetNotification(
                title: 'Viáticos aprobados',
                message: "{$expense->title} fue aprobado. Ya puedes subir tus facturas PDF/XML.",
                category: 'hr',
                actionUrl: '/viaticos',
            ));

            return $expense->fresh();
        }

        throw ValidationException::withMessages([
            'status' => 'Esta solicitud no está pendiente de aprobación.',
        ]);
    }
}
