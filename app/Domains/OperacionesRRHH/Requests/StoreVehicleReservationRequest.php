<?php

namespace App\Domains\OperacionesRRHH\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreVehicleReservationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->is_active ?? false;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'vehicle_id' => ['required', 'integer', 'exists:vehicles,id'],
            'purpose' => ['required', 'string', 'max:200'],
            'destination' => ['nullable', 'string', 'max:160'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'vehicle_id.required' => 'Selecciona un vehículo.',
            'vehicle_id.exists' => 'El vehículo seleccionado no es válido.',
            'purpose.required' => 'Indica el motivo de la reserva.',
            'starts_at.required' => 'La fecha y hora de salida son obligatorias.',
            'ends_at.required' => 'La fecha y hora de regreso son obligatorias.',
            'ends_at.after' => 'La hora de regreso debe ser posterior a la salida.',
        ];
    }
}
