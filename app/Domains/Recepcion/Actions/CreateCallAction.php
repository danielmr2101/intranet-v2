<?php

namespace App\Domains\Recepcion\Actions;

use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\Recepcion\Enums\CallStatus;
use App\Domains\Recepcion\Models\IncomingCall;
use App\Domains\Recepcion\Services\RouletteService;
use App\Models\User;

class CreateCallAction
{
    public function __construct(
        private readonly RouletteService $rouletteService,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(array $data, User $actor): IncomingCall
    {
        $useRoulette = (bool) ($data['use_roulette'] ?? false);
        $manualAssigneeId = isset($data['assigned_to']) ? (int) $data['assigned_to'] : null;

        $call = IncomingCall::query()->create([
            'caller_name' => $data['caller_name'],
            'caller_phone' => $data['caller_phone'] ?? null,
            'company' => $data['company'] ?? null,
            'subject' => $data['subject'],
            'notes' => $data['notes'] ?? null,
            'team_id' => $data['team_id'] ?? null,
            'assigned_to' => $useRoulette ? null : $manualAssigneeId,
            'assigned_via_roulette' => false,
            'status' => CallStatus::Pending,
            'created_by' => $actor->id,
        ]);

        if ($useRoulette) {
            $this->rouletteService->assignCall($call, isset($data['team_id']) ? (int) $data['team_id'] : null);
        } elseif ($manualAssigneeId !== null) {
            $assignee = User::query()->find($manualAssigneeId);
            $assignee?->notify(new IntranetNotification(
                title: "Llamada asignada: {$call->caller_name}",
                message: "Asunto: {$call->subject}",
                category: 'reception',
                actionUrl: '/recepcion',
            ));
        }

        return $call->fresh(['team', 'assignee']);
    }
}
