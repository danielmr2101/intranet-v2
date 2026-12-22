<?php

namespace App\Domains\Recepcion\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class SaveNoteRequest extends FormRequest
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
            'title' => ['required', 'string', 'max:140'],
            'content' => ['required', 'string', 'max:1500'],
            'is_pinned' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'El título de la nota es obligatorio.',
            'content.required' => 'El contenido de la nota es obligatorio.',
        ];
    }
}
