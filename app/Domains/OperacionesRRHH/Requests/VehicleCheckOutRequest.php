<?php

namespace App\Domains\OperacionesRRHH\Requests;

use App\Domains\OperacionesRRHH\Models\VehicleReservation;
use Illuminate\Foundation\Http\FormRequest;

class VehicleCheckOutRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var VehicleReservation|null $reservation */
        $reservation = $this->route('reservation');

        return $reservation !== null && ($this->user()?->can('checkOut', $reservation) ?? false);
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'km_out' => ['required', 'integer', 'min:0'],
            'fuel_out' => ['required', 'integer', 'min:0', 'max:100'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'km_out.required' => 'Ingresa el kilometraje de salida.',
            'fuel_out.required' => 'Ingresa el porcentaje de gasolina de salida.',
            'fuel_out.max' => 'La gasolina debe estar entre 0 y 100%.',
        ];
    }
}
