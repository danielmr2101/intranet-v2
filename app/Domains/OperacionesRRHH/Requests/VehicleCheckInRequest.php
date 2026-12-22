<?php

namespace App\Domains\OperacionesRRHH\Requests;

use App\Domains\OperacionesRRHH\Models\VehicleReservation;
use Illuminate\Foundation\Http\FormRequest;

class VehicleCheckInRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var VehicleReservation|null $reservation */
        $reservation = $this->route('reservation');

        return $reservation !== null && ($this->user()?->can('checkIn', $reservation) ?? false);
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'km_in' => ['required', 'integer', 'min:0'],
            'fuel_in' => ['required', 'integer', 'min:0', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'km_in.required' => 'Ingresa el kilometraje de regreso.',
            'fuel_in.required' => 'Ingresa el porcentaje de gasolina de regreso.',
            'fuel_in.max' => 'La gasolina debe estar entre 0 y 100%.',
        ];
    }
}
