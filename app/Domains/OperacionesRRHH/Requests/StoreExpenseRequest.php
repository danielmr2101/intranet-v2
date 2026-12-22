<?php

namespace App\Domains\OperacionesRRHH\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreExpenseRequest extends FormRequest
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
            'title' => ['required', 'string', 'max:160'],
            'destination' => ['nullable', 'string', 'max:160'],
            'departure_date' => ['required', 'date'],
            'return_date' => ['required', 'date', 'after_or_equal:departure_date'],
            'requested_amount' => ['required', 'numeric', 'min:1', 'max:999999.99'],
            'description' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'El concepto o motivo del viaje es obligatorio.',
            'departure_date.required' => 'La fecha de salida es obligatoria.',
            'return_date.required' => 'La fecha de regreso es obligatoria.',
            'return_date.after_or_equal' => 'La fecha de regreso debe ser igual o posterior a la salida.',
            'requested_amount.required' => 'El monto solicitado es obligatorio.',
            'requested_amount.min' => 'El monto solicitado debe ser mayor a 0.',
        ];
    }
}
