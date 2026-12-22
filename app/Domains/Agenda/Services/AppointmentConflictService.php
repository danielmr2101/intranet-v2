<?php

namespace App\Domains\Agenda\Services;

use App\Domains\Agenda\Models\Appointment;
use Carbon\CarbonInterface;
use Illuminate\Validation\ValidationException;

class AppointmentConflictService
{
    /**
     * Validate that no active appointment overlaps in room, team, or lawyer.
     *
     * @throws ValidationException
     */
    public function ensureNoConflicts(
        CarbonInterface $startsAt,
        CarbonInterface $endsAt,
        ?int $roomId,
        ?int $teamId,
        ?int $lawyerId,
        ?int $ignoreAppointmentId = null,
    ): void {
        $baseQuery = Appointment::query()
            ->active()
            ->overlapping($startsAt, $endsAt)
            ->when($ignoreAppointmentId !== null, fn ($q) => $q->whereKeyNot($ignoreAppointmentId));

        if ($roomId !== null && (clone $baseQuery)->where('room_id', $roomId)->exists()) {
            throw ValidationException::withMessages([
                'room_id' => 'La sala seleccionada ya está ocupada en ese horario.',
            ]);
        }

        if ($lawyerId !== null && (clone $baseQuery)->where('lawyer_id', $lawyerId)->exists()) {
            throw ValidationException::withMessages([
                'lawyer_id' => 'El abogado seleccionado ya tiene otra cita en ese horario.',
            ]);
        }

        if ($teamId !== null && (clone $baseQuery)->where('team_id', $teamId)->exists()) {
            throw ValidationException::withMessages([
                'team_id' => 'El equipo seleccionado ya tiene otra cita programada en ese horario.',
            ]);
        }
    }
}
