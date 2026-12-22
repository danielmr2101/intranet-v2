<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\Core\Actions\RecordAuditAction;
use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\OperacionesRRHH\Enums\ExpenseStatus;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;

class SettleExpenseRequestAction
{
    public function execute(ExpenseRequest $expense): ExpenseRequest
    {
        $expense->update([
            'status' => ExpenseStatus::Settled,
            'settled_at' => now(),
        ]);

        $expense->user->notify(new IntranetNotification(
            title: 'Comprobación de viáticos cerrada',
            message: "{$expense->title} fue marcado como comprobado.",
            category: 'hr',
            actionUrl: '/viaticos',
        ));

        app(RecordAuditAction::class)->execute(
            actor: auth()->user(),
            action: 'expense.settled',
            description: "Viáticos comprobados: {$expense->title}",
            auditable: $expense,
        );

        return $expense->fresh();
    }
}
