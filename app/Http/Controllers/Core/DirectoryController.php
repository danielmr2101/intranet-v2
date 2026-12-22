<?php

namespace App\Http\Controllers\Core;

use App\Domains\Core\Actions\UpdateUserOrgAction;
use App\Domains\Core\Models\Area;
use App\Domains\Core\Models\Position;
use App\Domains\Core\Models\Team;
use App\Domains\Core\Requests\UpdateUserOrgRequest;
use App\Domains\Core\Services\OrgChartService;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class DirectoryController extends Controller
{
    public function index(OrgChartService $orgChartService): Response
    {
        $users = $orgChartService->directoryUsers();

        return Inertia::render('Core/Directory/Index', [
            'users' => $users,
            'orgTree' => $orgChartService->buildTree($users),
            'areas' => Area::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'positions' => Position::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'area_id']),
            'teams' => Team::query()->active()->orderBy('name')->get(['id', 'name', 'color']),
            'canManage' => Gate::allows('manage-hr'),
        ]);
    }

    public function updateOrg(
        UpdateUserOrgRequest $request,
        User $user,
        UpdateUserOrgAction $action,
    ): RedirectResponse {
        $action->execute($user, $request->validated());

        return redirect()
            ->route('directory.index')
            ->with('success', "Estructura organizacional de {$user->name} actualizada.");
    }
}
