<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Agenda\Models\Appointment;
use App\Models\User;

class CancelAppointmentAction
{
    public function execute(Appointment $appointment, string $reason, User $actor): Appointment
    {
        $appointment->update([
            'status' => AppointmentStatus::Cancelled,
            'cancellation_reason' => $reason,
            'cancelled_at' => now(),
            'cancelled_by' => $actor->id,
        ]);

        return $appointment->fresh();
    }
}
