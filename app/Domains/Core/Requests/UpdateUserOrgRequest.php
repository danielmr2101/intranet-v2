<?php

namespace App\Domains\Core\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class UpdateUserOrgRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows('manage-hr');
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        /** @var User|null $target */
        $target = $this->route('user');

        return [
            'area_id' => ['nullable', 'integer', 'exists:areas,id'],
            'position_id' => ['nullable', 'integer', 'exists:positions,id'],
            'team_id' => ['nullable', 'integer', 'exists:teams,id'],
            'manager_id' => [
                'nullable',
                'integer',
                'exists:users,id',
                Rule::notIn($target ? [$target->id] : []),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'manager_id.not_in' => 'Un usuario no puede ser su propio jefe directo.',
            'manager_id.exists' => 'El jefe directo seleccionado no es válido.',
            'area_id.exists' => 'El área seleccionada no es válida.',
            'position_id.exists' => 'El puesto seleccionado no es válido.',
            'team_id.exists' => 'El equipo seleccionado no es válido.',
        ];
    }
}
