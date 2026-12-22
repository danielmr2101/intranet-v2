<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Agenda\Models\Appointment;
use App\Domains\Agenda\Services\AppointmentConflictService;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class SaveAppointmentAction
{
    public function __construct(
        private readonly AppointmentConflictService $conflictService,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(array $data, User $actor, ?Appointment $appointment = null): Appointment
    {
        $startsAt = Carbon::parse($data['starts_at']);
        $endsAt = Carbon::parse($data['ends_at']);
        $roomId = isset($data['room_id']) ? (int) $data['room_id'] : null;
        $teamId = isset($data['team_id']) ? (int) $data['team_id'] : null;
        $lawyerId = isset($data['lawyer_id']) ? (int) $data['lawyer_id'] : null;

        $this->conflictService->ensureNoConflicts(
            startsAt: $startsAt,
            endsAt: $endsAt,
            roomId: $roomId,
            teamId: $teamId,
            lawyerId: $lawyerId,
            ignoreAppointmentId: $appointment?->id,
        );

        $attributes = [
            'title' => $data['title'],
            'client_name' => $data['client_name'],
            'client_email' => $data['client_email'] ?? null,
            'client_phone' => $data['client_phone'] ?? null,
            'room_id' => $roomId,
            'team_id' => $teamId,
            'lawyer_id' => $lawyerId,
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
            'notes' => $data['notes'] ?? null,
        ];

        if ($appointment !== null) {
            $appointment->update($attributes);

            return $appointment->fresh(['room', 'team', 'lawyer']);
        }

        return Appointment::query()->create([
            ...$attributes,
            'created_by' => $actor->id,
            'status' => AppointmentStatus::Scheduled,
            'qr_token' => Str::random(40),
        ]);
    }
}
