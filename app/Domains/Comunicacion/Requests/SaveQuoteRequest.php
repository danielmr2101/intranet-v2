<?php

namespace App\Domains\Comunicacion\Requests;

use App\Domains\Comunicacion\Models\MotivationalQuote;
use Illuminate\Foundation\Http\FormRequest;

class SaveQuoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var MotivationalQuote|null $quote */
        $quote = $this->route('quote');

        return $quote
            ? ($this->user()?->can('update', $quote) ?? false)
            : ($this->user()?->can('create', MotivationalQuote::class) ?? false);
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'quote' => ['required', 'string', 'max:500'],
            'author' => ['nullable', 'string', 'max:120'],
            'scheduled_date' => ['nullable', 'date'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'quote.required' => 'La frase motivacional es obligatoria.',
            'quote.max' => 'La frase no debe exceder 500 caracteres.',
            'author.max' => 'El autor no debe exceder 120 caracteres.',
            'scheduled_date.date' => 'La fecha programada debe ser válida.',
        ];
    }
}
