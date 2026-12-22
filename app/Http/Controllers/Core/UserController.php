<?php

namespace App\Http\Controllers\Core;

use App\Domains\Core\Actions\CreateUserAction;
use App\Domains\Core\Actions\RecordAuditAction;
use App\Domains\Core\Actions\UpdateUserAction;
use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Models\Team;
use App\Domains\Core\Requests\StoreUserRequest;
use App\Domains\Core\Requests\UpdateUserRequest;
use App\Domains\Core\Support\PaginationPayload;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('manage-hr');

        $search = trim($request->string('q')->toString());

        $paginator = User::query()
            ->with('team:id,name,color')
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString();

        $users = $paginator->getCollection()->map(fn (User $u): array => [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'role' => $u->role->value,
            'role_label' => $u->role->label(),
            'is_active' => $u->is_active,
            'team_id' => $u->team_id,
            'vacation_days_balance' => $u->vacation_days_balance,
            'team' => $u->team ? ['id' => $u->team->id, 'name' => $u->team->name, 'color' => $u->team->color] : null,
        ]);

        return Inertia::render('Core/Users/Index', [
            'users' => $users,
            'pagination' => PaginationPayload::from($paginator),
            'search' => $search,
            'teams' => Team::query()->active()->orderBy('name')->get(['id', 'name']),
            'roles' => collect(UserRole::cases())->map(fn (UserRole $r): array => [
                'value' => $r->value,
                'label' => $r->label(),
            ])->values(),
            'canChangeRoles' => $request->user()->isSuperAdmin(),
        ]);
    }

    public function store(StoreUserRequest $request, CreateUserAction $action): RedirectResponse
    {
        $action->execute($request->user(), $request->validated());

        return back()->with('success', 'Usuario creado correctamente.');
    }

    public function update(UpdateUserRequest $request, User $user, UpdateUserAction $action): RedirectResponse
    {
        $action->execute($request->user(), $user, $request->validated());

        return back()->with('success', 'Usuario actualizado correctamente.');
    }

    public function toggleActive(Request $request, User $user, RecordAuditAction $audit): RedirectResponse
    {
        Gate::authorize('update', $user);

        if ($request->user()->is($user)) {
            return back()->with('error', 'No puedes desactivar tu propia cuenta.');
        }

        $user->update(['is_active' => ! $user->is_active]);

        $audit->execute(
            actor: $request->user(),
            action: 'user.status_toggled',
            description: "Estado de {$user->name} cambiado a ".($user->is_active ? 'activo' : 'inactivo'),
            auditable: $user,
            metadata: ['is_active' => $user->is_active],
        );

        return back()->with('success', 'Estado del usuario actualizado.');
    }
}
