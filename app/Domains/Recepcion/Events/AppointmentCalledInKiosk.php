<?php

namespace App\Domains\Recepcion\Events;

use App\Domains\Agenda\Models\Appointment;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class AppointmentCalledInKiosk implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public readonly Appointment $appointment,
    ) {}

    /**
     * @return list<Channel>
     */
    public function broadcastOn(): array
    {
        return [new Channel('kiosk-screen')];
    }

    public function broadcastAs(): string
    {
        return 'appointment.called';
    }

    /**
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return [
            'id' => $this->appointment->id,
            'client_name' => $this->appointment->client_name,
            'room' => $this->appointment->room?->name,
            'lawyer' => $this->appointment->lawyer?->name,
            'status' => $this->appointment->status->value,
        ];
    }
}
