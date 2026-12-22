<?php

namespace App\Http\Controllers\Core;

use App\Domains\Core\Actions\DeleteTeamAction;
use App\Domains\Core\Actions\SaveTeamAction;
use App\Domains\Core\Models\Area;
use App\Domains\Core\Models\Team;
use App\Domains\Core\Requests\SaveTeamRequest;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class TeamController extends Controller
{
    public function index(): Response
    {
        Gate::authorize('viewAny', Team::class);

        $teams = Team::query()
            ->with([
                'lead:id,name,email',
                'area:id,name',
                'members:id,name,email,role,team_id',
            ])
            ->orderBy('name')
            ->get();

        $users = User::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'team_id']);

        $areas = Area::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('Core/Teams/Index', [
            'teams' => $teams,
            'users' => $users,
            'areas' => $areas,
            'canManage' => Gate::allows('create', Team::class),
        ]);
    }

    public function store(SaveTeamRequest $request, SaveTeamAction $action): RedirectResponse
    {
        $action->execute($request->validated());

        return redirect()
            ->route('teams.index')
            ->with('success', 'Equipo creado correctamente.');
    }

    public function update(SaveTeamRequest $request, Team $team, SaveTeamAction $action): RedirectResponse
    {
        $action->execute($request->validated(), $team);

        return redirect()
            ->route('teams.index')
            ->with('success', 'Equipo actualizado correctamente.');
    }

    public function destroy(Team $team, DeleteTeamAction $action): RedirectResponse
    {
        Gate::authorize('delete', $team);

        $action->execute($team);

        return redirect()
            ->route('teams.index')
            ->with('success', 'Equipo eliminado correctamente.');
    }
}
