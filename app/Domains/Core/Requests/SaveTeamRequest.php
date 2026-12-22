<?php

namespace App\Domains\Core\Requests;

use App\Domains\Core\Models\Team;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveTeamRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Team|null $team */
        $team = $this->route('team');

        return $team
            ? ($this->user()?->can('update', $team) ?? false)
            : ($this->user()?->can('create', Team::class) ?? false);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        /** @var Team|null $team */
        $team = $this->route('team');

        return [
            'name' => ['required', 'string', 'max:120', Rule::unique('teams', 'name')->ignore($team?->id)],
            'description' => ['nullable', 'string', 'max:255'],
            'lead_id' => ['nullable', 'integer', 'exists:users,id'],
            'area_id' => ['nullable', 'integer', 'exists:areas,id'],
            'color' => ['nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'is_active' => ['sometimes', 'boolean'],
            'member_ids' => ['sometimes', 'array'],
            'member_ids.*' => ['integer', 'exists:users,id'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'El nombre del equipo es obligatorio.',
            'name.unique' => 'Ya existe un equipo con ese nombre.',
            'lead_id.exists' => 'El líder seleccionado no es válido.',
            'area_id.exists' => 'El área seleccionada no es válida.',
            'color.regex' => 'El color debe tener formato hexadecimal (#RRGGBB).',
        ];
    }
}
