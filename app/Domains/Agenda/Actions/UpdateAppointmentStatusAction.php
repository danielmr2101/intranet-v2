<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Agenda\Models\Appointment;
use App\Domains\Recepcion\Events\AppointmentCalledInKiosk;
use Illuminate\Validation\ValidationException;

class UpdateAppointmentStatusAction
{
    /**
     * @throws ValidationException
     */
    public function execute(Appointment $appointment, AppointmentStatus $status): Appointment
    {
        if ($status === AppointmentStatus::Cancelled) {
            throw ValidationException::withMessages([
                'status' => 'Usa la acción de cancelación para registrar el motivo.',
            ]);
        }

        $appointment->update(['status' => $status]);
        $fresh = $appointment->fresh(['room', 'lawyer']);

        if ($status === AppointmentStatus::InRoom && $fresh !== null) {
            AppointmentCalledInKiosk::dispatch($fresh);
        }

        return $fresh;
    }
}
