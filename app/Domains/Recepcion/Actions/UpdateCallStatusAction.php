<?php

namespace App\Domains\Recepcion\Actions;

use App\Domains\Recepcion\Enums\CallStatus;
use App\Domains\Recepcion\Models\IncomingCall;

class UpdateCallStatusAction
{
    public function execute(IncomingCall $call, CallStatus $status): IncomingCall
    {
        $call->update([
            'status' => $status,
            'resolved_at' => $status === CallStatus::Resolved ? now() : null,
        ]);

        return $call->fresh();
    }
}
