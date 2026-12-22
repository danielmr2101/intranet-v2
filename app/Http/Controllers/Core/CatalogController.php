<?php

namespace App\Http\Controllers\Core;

use App\Domains\Core\Actions\DeleteCatalogItemAction;
use App\Domains\Core\Actions\SaveCatalogItemAction;
use App\Domains\Core\Requests\SaveCatalogItemRequest;
use App\Domains\Core\Support\CatalogRegistry;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function index(Request $request): Response
    {
        $activeTab = $request->string('tab')->toString();
        if (! CatalogRegistry::exists($activeTab)) {
            $activeTab = 'areas';
        }

        return Inertia::render('Core/Catalogs/Index', [
            'catalogs' => CatalogRegistry::allGrouped(),
            'activeTab' => $activeTab,
            'canManage' => Gate::allows('manage-catalogs'),
        ]);
    }

    public function store(SaveCatalogItemRequest $request, string $catalog, SaveCatalogItemAction $action): RedirectResponse
    {
        $action->execute($catalog, $request->validated());

        return redirect()
            ->route('catalogs.index', ['tab' => $catalog])
            ->with('success', CatalogRegistry::label($catalog).': registro creado.');
    }

    public function update(SaveCatalogItemRequest $request, string $catalog, int $id, SaveCatalogItemAction $action): RedirectResponse
    {
        $action->execute($catalog, $request->validated(), $id);

        return redirect()
            ->route('catalogs.index', ['tab' => $catalog])
            ->with('success', CatalogRegistry::label($catalog).': registro actualizado.');
    }

    public function destroy(string $catalog, int $id, DeleteCatalogItemAction $action): RedirectResponse
    {
        Gate::authorize('manage-catalogs');

        $action->execute($catalog, $id);

        return redirect()
            ->route('catalogs.index', ['tab' => $catalog])
            ->with('success', CatalogRegistry::label($catalog).': registro eliminado.');
    }
}
