<?php

namespace App\Domains\Recepcion\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class SaveKioskAdRequest extends FormRequest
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
            'title' => ['required', 'string', 'max:160'],
            'body' => ['nullable', 'string', 'max:600'],
            'image_url' => ['nullable', 'url', 'max:500'],
            'display_order' => ['sometimes', 'integer', 'min:0', 'max:999'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'El título del anuncio es obligatorio.',
            'image_url.url' => 'La URL de imagen debe ser válida.',
        ];
    }
}
