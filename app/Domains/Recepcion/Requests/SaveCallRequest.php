<?php

namespace App\Domains\Recepcion\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class SaveCallRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows('manage-reception');
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'caller_name' => ['required', 'string', 'max:160'],
            'caller_phone' => ['nullable', 'string', 'max:30'],
            'company' => ['nullable', 'string', 'max:160'],
            'subject' => ['required', 'string', 'max:200'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'team_id' => ['nullable', 'integer', 'exists:teams,id'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'use_roulette' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'caller_name.required' => 'El nombre de quien llama es obligatorio.',
            'subject.required' => 'El asunto de la llamada es obligatorio.',
            'team_id.exists' => 'El equipo seleccionado no es válido.',
            'assigned_to.exists' => 'El abogado seleccionado no es válido.',
        ];
    }
}
