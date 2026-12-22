<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\OperacionesRRHH\Enums\ExpenseStatus;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use App\Models\User;

class CreateExpenseRequestAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(User $user, array $data): ExpenseRequest
    {
        $leaderId = $this->resolveLeaderId($user);
        $initialStatus = $leaderId !== null ? ExpenseStatus::PendingLeader : ExpenseStatus::PendingHr;

        $expense = ExpenseRequest::query()->create([
            'user_id' => $user->id,
            'title' => $data['title'],
            'destination' => $data['destination'] ?? null,
            'departure_date' => $data['departure_date'],
            'return_date' => $data['return_date'],
            'requested_amount' => $data['requested_amount'],
            'description' => $data['description'] ?? null,
            'status' => $initialStatus,
            'leader_id' => $leaderId,
        ]);

        if ($leaderId !== null) {
            User::query()->find($leaderId)?->notify(new IntranetNotification(
                title: "Solicitud de viáticos: {$user->name}",
                message: "{$expense->title} (\${$expense->requested_amount})",
                category: 'hr',
                actionUrl: '/viaticos',
            ));
        } else {
            User::query()
                ->where('is_active', true)
                ->whereIn('role', [UserRole::HrAdmin->value, UserRole::SuperAdmin->value])
                ->whereKeyNot($user->id)
                ->get()
                ->each(fn (User $hr) => $hr->notify(new IntranetNotification(
                    title: "Viáticos pendientes RRHH: {$user->name}",
                    message: "{$expense->title} (\${$expense->requested_amount})",
                    category: 'hr',
                    actionUrl: '/viaticos',
                )));
        }

        return $expense->fresh(['user', 'leader']);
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
