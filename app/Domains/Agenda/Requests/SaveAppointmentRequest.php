<?php

namespace App\Domains\Agenda\Requests;

use App\Domains\Agenda\Models\Appointment;
use Illuminate\Foundation\Http\FormRequest;

class SaveAppointmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Appointment|null $appointment */
        $appointment = $this->route('appointment');

        return $appointment
            ? ($this->user()?->can('update', $appointment) ?? false)
            : ($this->user()?->can('create', Appointment::class) ?? false);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:160'],
            'client_name' => ['required', 'string', 'max:160'],
            'client_email' => ['nullable', 'email', 'max:160'],
            'client_phone' => ['nullable', 'string', 'max:30'],
            'room_id' => ['nullable', 'integer', 'exists:rooms,id'],
            'team_id' => ['nullable', 'integer', 'exists:teams,id'],
            'lawyer_id' => ['nullable', 'integer', 'exists:users,id'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'El asunto de la cita es obligatorio.',
            'client_name.required' => 'El nombre del cliente es obligatorio.',
            'client_email.email' => 'El correo del cliente no es válido.',
            'starts_at.required' => 'La fecha y hora de inicio son obligatorias.',
            'ends_at.required' => 'La fecha y hora de fin son obligatorias.',
            'ends_at.after' => 'La hora de fin debe ser posterior a la hora de inicio.',
            'room_id.exists' => 'La sala seleccionada no es válida.',
            'team_id.exists' => 'El equipo seleccionado no es válido.',
            'lawyer_id.exists' => 'El abogado seleccionado no es válido.',
        ];
    }
}
