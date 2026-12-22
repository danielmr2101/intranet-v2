<?php

namespace App\Http\Controllers\Recepcion;

use App\Domains\Clientes\Models\Client;
use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Models\Team;
use App\Domains\Core\Support\PaginationPayload;
use App\Domains\Recepcion\Actions\CreateCallAction;
use App\Domains\Recepcion\Actions\SaveNoteAction;
use App\Domains\Recepcion\Actions\UpdateCallStatusAction;
use App\Domains\Recepcion\Enums\CallStatus;
use App\Domains\Recepcion\Models\IncomingCall;
use App\Domains\Recepcion\Models\ReceptionNote;
use App\Domains\Recepcion\Requests\SaveCallRequest;
use App\Domains\Recepcion\Requests\SaveNoteRequest;
use App\Domains\Recepcion\Services\RouletteService;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ReceptionController extends Controller
{
    public function index(Request $request, RouletteService $rouletteService): Response
    {
        $user = $request->user();
        $canManage = Gate::allows('manage-reception');

        $callsPaginator = IncomingCall::query()
            ->with(['team:id,name,color', 'assignee:id,name', 'creator:id,name'])
            ->when(! $canManage, function ($query) use ($user) {
                $query->where(function ($sub) use ($user) {
                    $sub->where('assigned_to', $user->id)
                        ->when($user->team_id !== null, fn ($q) => $q->orWhere('team_id', $user->team_id));
                });
            })
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $visibleClients = Client::query()
            ->visibleTo($user)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'company_name', 'phone', 'email', 'tier', 'team_id', 'preferences']);

        $clientByName = $visibleClients->keyBy(fn (Client $c) => mb_strtolower(trim($c->name)));

        $calls = $callsPaginator->getCollection()
            ->map(function (IncomingCall $call) use ($user, $clientByName): array {
                $matched = $clientByName->get(mb_strtolower(trim($call->caller_name)));

                return [
                    'id' => $call->id,
                    'caller_name' => $call->caller_name,
                    'caller_phone' => $call->caller_phone,
                    'company' => $call->company,
                    'subject' => $call->subject,
                    'notes' => $call->notes,
                    'status' => $call->status->value,
                    'status_label' => $call->status->label(),
                    'assigned_via_roulette' => $call->assigned_via_roulette,
                    'team' => $call->team ? [
                        'id' => $call->team->id,
                        'name' => $call->team->name,
                        'color' => $call->team->color,
                    ] : null,
                    'assignee' => $call->assignee ? [
                        'id' => $call->assignee->id,
                        'name' => $call->assignee->name,
                    ] : null,
                    'client_profile' => $matched ? [
                        'tier' => $matched->tier->value,
                        'tier_label' => $matched->tier->label(),
                        'preferences' => $matched->preferences,
                    ] : null,
                    'created_at' => $call->created_at?->diffForHumans(),
                    'can_update_status' => $user->can('updateStatus', $call),
                ];
            });

        $notes = ReceptionNote::query()
            ->with('creator:id,name')
            ->orderByDesc('is_pinned')
            ->latest()
            ->limit(30)
            ->get()
            ->map(fn (ReceptionNote $note): array => [
                'id' => $note->id,
                'title' => $note->title,
                'content' => $note->content,
                'is_pinned' => $note->is_pinned,
                'creator' => $note->creator ? ['id' => $note->creator->id, 'name' => $note->creator->name] : null,
                'created_at' => $note->created_at?->diffForHumans(),
            ]);

        $availability = $rouletteService->candidates()->map(fn (array $item): array => [
            'id' => $item['user']->id,
            'name' => $item['user']->name,
            'team' => $item['user']->team ? [
                'id' => $item['user']->team->id,
                'name' => $item['user']->team->name,
                'color' => $item['user']->team->color,
            ] : null,
            'available' => $item['available'],
            'active_load' => $item['active_load'],
        ])->values();

        return Inertia::render('Recepcion/Index', [
            'calls' => $calls,
            'pagination' => PaginationPayload::from($callsPaginator),
            'notes' => $notes,
            'availability' => $availability,
            'teams' => Team::query()->active()->orderBy('name')->get(['id', 'name', 'color']),
            'lawyers' => User::query()
                ->where('is_active', true)
                ->whereIn('role', [UserRole::TeamLead->value, UserRole::Collaborator->value])
                ->orderBy('name')
                ->get(['id', 'name', 'team_id']),
            'clients' => $visibleClients->map(fn (Client $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'company_name' => $c->company_name,
                'phone' => $c->phone,
                'team_id' => $c->team_id,
                'tier' => $c->tier->value,
                'tier_label' => $c->tier->label(),
                'preferences' => $c->preferences,
            ])->values(),
            'canManage' => $canManage,
        ]);
    }

    public function storeCall(SaveCallRequest $request, CreateCallAction $action): RedirectResponse
    {
        $action->execute($request->validated(), $request->user());

        return back()->with('success', 'Llamada registrada correctamente.');
    }

    public function spinRoulette(IncomingCall $call, RouletteService $rouletteService): RedirectResponse
    {
        Gate::authorize('manage-reception');

        $lawyer = $rouletteService->assignCall($call);

        if ($lawyer === null) {
            return back()->with('error', 'No hay abogados activos disponibles para asignar.');
        }

        return back()->with('success', "Llamada asignada por ruleta a {$lawyer->name}.");
    }

    public function updateCallStatus(
        Request $request,
        IncomingCall $call,
        UpdateCallStatusAction $action,
    ): RedirectResponse {
        Gate::authorize('updateStatus', $call);

        $validated = $request->validate([
            'status' => ['required', Rule::in(CallStatus::values())],
        ]);

        $action->execute($call, CallStatus::from($validated['status']));

        return back()->with('success', 'Estado de llamada actualizado.');
    }

    public function storeNote(SaveNoteRequest $request, SaveNoteAction $action): RedirectResponse
    {
        $action->create($request->validated(), $request->user());

        return back()->with('success', 'Nota agregada.');
    }

    public function togglePinNote(ReceptionNote $note, SaveNoteAction $action): RedirectResponse
    {
        Gate::authorize('manage-reception');
        $action->togglePin($note);

        return back();
    }

    public function destroyNote(ReceptionNote $note): RedirectResponse
    {
        Gate::authorize('manage-reception');
        $note->delete();

        return back()->with('success', 'Nota eliminada.');
    }
}
