<?php

namespace App\Domains\Recepcion\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SubmitSurveyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'overall_rating' => ['required', 'integer', 'min:1', 'max:5'],
            'attention_rating' => ['required', 'integer', 'min:1', 'max:5'],
            'wait_time_rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comments' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'overall_rating.required' => 'Califica tu experiencia general.',
            'attention_rating.required' => 'Califica la atención recibida.',
            'wait_time_rating.required' => 'Califica el tiempo de espera.',
        ];
    }
}
