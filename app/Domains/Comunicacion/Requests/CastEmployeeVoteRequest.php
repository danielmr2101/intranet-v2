<?php

namespace App\Domains\Comunicacion\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CastEmployeeVoteRequest extends FormRequest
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
            'candidate_id' => ['required', 'integer', 'exists:users,id'],
            'reason' => ['nullable', 'string', 'max:400'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'candidate_id.required' => 'Selecciona un colaborador para votar.',
            'candidate_id.exists' => 'El colaborador seleccionado no es válido.',
        ];
    }
}
