<?php

namespace App\Http\Controllers\Comunicacion;

use App\Domains\Comunicacion\Actions\DeleteQuoteAction;
use App\Domains\Comunicacion\Actions\SaveQuoteAction;
use App\Domains\Comunicacion\Models\MotivationalQuote;
use App\Domains\Comunicacion\Requests\SaveQuoteRequest;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class MotivationalQuoteController extends Controller
{
    public function index(): Response
    {
        Gate::authorize('viewAny', MotivationalQuote::class);

        $quotes = MotivationalQuote::query()
            ->with('creator:id,name')
            ->orderByDesc('scheduled_date')
            ->orderByDesc('id')
            ->get();

        return Inertia::render('Comunicacion/Quotes/Index', [
            'quotes' => $quotes,
            'canManage' => Gate::allows('create', MotivationalQuote::class),
        ]);
    }

    public function store(SaveQuoteRequest $request, SaveQuoteAction $action): RedirectResponse
    {
        $action->execute($request->validated(), $request->user());

        return redirect()
            ->route('quotes.index')
            ->with('success', 'Frase motivacional creada.');
    }

    public function update(
        SaveQuoteRequest $request,
        MotivationalQuote $quote,
        SaveQuoteAction $action,
    ): RedirectResponse {
        $action->execute($request->validated(), $request->user(), $quote);

        return redirect()
            ->route('quotes.index')
            ->with('success', 'Frase motivacional actualizada.');
    }

    public function destroy(MotivationalQuote $quote, DeleteQuoteAction $action): RedirectResponse
    {
        Gate::authorize('delete', $quote);

        $action->execute($quote);

        return redirect()
            ->route('quotes.index')
            ->with('success', 'Frase motivacional eliminada.');
    }
}
