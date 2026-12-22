<?php

namespace App\Http\Controllers\Core;

use App\Domains\Core\Actions\UpdateProfileAction;
use App\Domains\Core\Requests\UpdateProfileRequest;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('Core/Profile/Edit', [
            'profile' => [
                'name' => $user->name,
                'email' => $user->email,
                'role_label' => $user->role->label(),
                'vacation_days_balance' => $user->vacation_days_balance,
            ],
        ]);
    }

    public function update(UpdateProfileRequest $request, UpdateProfileAction $action): RedirectResponse
    {
        $action->execute($request->user(), $request->validated());

        return back()->with('success', 'Perfil actualizado correctamente.');
    }
}
