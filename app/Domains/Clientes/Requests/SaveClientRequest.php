<?php

namespace App\Domains\Clientes\Requests;

use App\Domains\Clientes\Enums\ClientTier;
use App\Domains\Clientes\Enums\ClientType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:180'],
            'type' => ['required', Rule::enum(ClientType::class)],
            'tier' => ['required', Rule::enum(ClientTier::class)],
            'company_name' => ['nullable', 'string', 'max:180'],
            'email' => ['nullable', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:40'],
            'team_id' => ['nullable', 'integer', 'exists:teams,id'],
            'responsible_id' => ['nullable', 'integer', 'exists:users,id'],
            'special_date' => ['nullable', 'date'],
            'special_date_label' => ['nullable', 'string', 'max:60'],
            'preferences' => ['nullable', 'string', 'max:1000'],
            'notes' => ['nullable', 'string', 'max:1500'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'El nombre o razón social del cliente es obligatorio.',
            'email.email' => 'Ingresa un correo electrónico válido.',
        ];
    }
}
