<?php

namespace App\Http\Controllers\Auth;

use App\Domains\Core\Actions\AuthenticateUserAction;
use App\Domains\Core\Actions\LogoutUserAction;
use App\Domains\Core\Requests\LoginRequest;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Auth/Login');
    }

    public function store(LoginRequest $request, AuthenticateUserAction $action): RedirectResponse
    {
        $action->execute(
            email: $request->string('email')->toString(),
            password: $request->string('password')->toString(),
            remember: $request->boolean('remember'),
            request: $request,
        );

        return redirect()->intended(route('home'));
    }

    public function destroy(Request $request, LogoutUserAction $action): RedirectResponse
    {
        $action->execute($request);

        return redirect()->route('login');
    }
}
