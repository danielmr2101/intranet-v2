<?php

namespace App\Domains\Core\Requests;

use App\Domains\Core\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var User|null $target */
        $target = $this->route('user');

        return $target !== null && ($this->user()?->can('update', $target) ?? false);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        /** @var User|null $target */
        $target = $this->route('user');

        return [
            'name' => ['required', 'string', 'max:160'],
            'email' => ['required', 'email', 'max:160', Rule::unique('users', 'email')->ignore($target?->id)],
            'role' => ['sometimes', Rule::in(UserRole::values())],
            'team_id' => ['nullable', 'integer', 'exists:teams,id'],
            'vacation_days_balance' => ['sometimes', 'integer', 'min:0', 'max:60'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
