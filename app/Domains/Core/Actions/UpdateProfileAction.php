<?php

namespace App\Domains\Core\Actions;

use App\Models\User;
use Illuminate\Support\Facades\Hash;

class UpdateProfileAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(User $user, array $data): User
    {
        $attributes = [
            'name' => $data['name'],
        ];

        if (! empty($data['password'])) {
            $attributes['password'] = Hash::make((string) $data['password']);
        }

        $user->update($attributes);

        return $user->fresh();
    }
}
