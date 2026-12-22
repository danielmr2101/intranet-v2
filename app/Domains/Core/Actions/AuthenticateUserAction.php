<?php

namespace App\Domains\Core\Actions;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthenticateUserAction
{
    /**
     * Attempt to authenticate a user and validate active status.
     *
     * @throws ValidationException
     */
    public function execute(string $email, string $password, bool $remember, Request $request): User
    {
        $credentials = [
            'email' => mb_strtolower(trim($email)),
            'password' => $password,
        ];

        if (! Auth::attempt($credentials, $remember)) {
            throw ValidationException::withMessages([
                'email' => 'Las credenciales no coinciden con nuestros registros.',
            ]);
        }

        /** @var User $user */
        $user = Auth::user();

        if (! $user->is_active) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            throw ValidationException::withMessages([
                'email' => 'Tu cuenta está desactivada. Contacta a Administración.',
            ]);
        }

        $request->session()->regenerate();

        return $user;
    }
}
