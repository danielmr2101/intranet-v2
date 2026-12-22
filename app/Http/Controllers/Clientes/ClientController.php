<?php

namespace App\Http\Controllers\Clientes;

use App\Domains\Agenda\Models\Appointment;
use App\Domains\Clientes\Actions\SaveClientAction;
use App\Domains\Clientes\Enums\ClientTier;
use App\Domains\Clientes\Enums\ClientType;
use App\Domains\Clientes\Models\Client;
use App\Domains\Clientes\Policies\ClientPolicy;
use App\Domains\Clientes\Requests\SaveClientRequest;
use App\Domains\Core\Actions\RecordAuditAction;
use App\Domains\Core\Models\Team;
use App\Domains\Recepcion\Models\IncomingCall;
use App\Http\Controllers\Controller;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ClientController extends Controller
{
    public function __construct(
        private readonly ClientPolicy $policy,
        private readonly SaveClientAction $saveClient,
        private readonly RecordAuditAction $audit,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $today = CarbonImmutable::today();
        $currentYear = $today->year;

        $allVisible = Client::query()
            ->visibleTo($user)
            ->with(['team:id,name,color', 'responsible:id,name'])
            ->orderByRaw("CASE tier WHEN 'vip' THEN 1 WHEN 'corporate' THEN 2 WHEN 'frequent' THEN 3 ELSE 4 END")
            ->orderBy('name')
            ->get();

        $upcomingCelebrations = $allVisible
            ->filter(fn (Client $c) => $c->is_active && $c->special_date !== null)
            ->map(function (Client $c) use ($today, $currentYear) {
                $days = $c->daysUntilSpecialDate($today);

                return [
                    'id' => $c->id,
                    'name' => $c->name,
                    'company_name' => $c->company_name,
                    'tier' => $c->tier->value,
                    'tier_label' => $c->tier->label(),
                    'email' => $c->email,
                    'phone' => $c->phone,
                    'special_date' => $c->special_date?->format('Y-m-d'),
                    'special_date_label' => $c->special_date_label ?: 'Cumpleaños',
                    'days_until' => $days,
                    'congratulated_this_year' => $c->last_congratulated_year === $currentYear,
                    'preferences' => $c->preferences,
                ];
            })
            ->filter(fn (array $item) => $item['days_until'] !== null && $item['days_until'] <= 15)
            ->sortBy('days_until')
            ->values();

        $teams = Team::query()->active()->orderBy('name')->get(['id', 'name', 'color']);
        $users = User::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'team_id']);

        return Inertia::render('Clientes/Index', [
            'clients' => $allVisible->map(fn (Client $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'type' => $c->type->value,
                'type_label' => $c->type->label(),
                'tier' => $c->tier->value,
                'tier_label' => $c->tier->label(),
                'company_name' => $c->company_name,
                'email' => $c->email,
                'phone' => $c->phone,
                'team_id' => $c->team_id,
                'team' => $c->team ? [
                    'id' => $c->team->id,
                    'name' => $c->team->name,
                    'color' => $c->team->color,
                ] : null,
                'responsible_id' => $c->responsible_id,
                'responsible_name' => $c->responsible?->name,
                'special_date' => $c->special_date?->format('Y-m-d'),
                'special_date_label' => $c->special_date_label,
                'congratulated_this_year' => $c->last_congratulated_year === $currentYear,
                'preferences' => $c->preferences,
                'notes' => $c->notes,
                'is_active' => $c->is_active,
                'can_manage' => $this->policy->manage($user, $c),
                'can_delete' => $this->policy->delete($user, $c),
            ])->values(),
            'upcomingCelebrations' => $upcomingCelebrations,
            'teams' => $teams,
            'users' => $users,
            'options' => [
                'types' => collect(ClientType::cases())->map(fn ($t) => [
                    'value' => $t->value,
                    'label' => $t->label(),
                ])->values(),
                'tiers' => collect(ClientTier::cases())->map(fn ($t) => [
                    'value' => $t->value,
                    'label' => $t->label(),
                ])->values(),
            ],
        ]);
    }

    public function store(SaveClientRequest $request): RedirectResponse
    {
        $client = $this->saveClient->create($request->validated(), $request->user());
        $this->audit->execute($request->user(), 'clients.created', "Agregó al cliente '{$client->name}' ({$client->tier->label()})", $client);

        return back()->with('success', 'Cliente agregado a la cartera.');
    }

    public function update(SaveClientRequest $request, Client $client): RedirectResponse
    {
        abort_unless($this->policy->manage($request->user(), $client), 403);

        $this->saveClient->update($client, $request->validated());

        return back()->with('success', 'Cliente actualizado.');
    }

    public function congratulate(Request $request, Client $client): RedirectResponse
    {
        abort_unless($this->policy->manage($request->user(), $client), 403);

        $this->saveClient->markCongratulated($client, CarbonImmutable::today()->year);
        $this->audit->execute($request->user(), 'clients.congratulated', "Registró felicitación para '{$client->name}'", $client);

        return back()->with('success', "Felicitación registrada para {$client->name}.");
    }

    public function destroy(Request $request, Client $client): RedirectResponse
    {
        abort_unless($this->policy->delete($request->user(), $client), 403);

        $name = $client->name;
        $this->audit->execute($request->user(), 'clients.deleted', "Eliminó al cliente '{$name}'", $client);
        $client->delete();

        return back()->with('success', 'Cliente eliminado de la cartera.');
    }

    public function history(Request $request, Client $client): JsonResponse
    {
        abort_unless($this->policy->view($request->user(), $client), 403);

        $lowerName = mb_strtolower(trim($client->name));
        $lowerEmail = $client->email ? mb_strtolower(trim($client->email)) : null;

        $appointments = Appointment::query()
            ->where(function ($q) use ($lowerName, $lowerEmail) {
                $q->whereRaw('LOWER(client_name) = ?', [$lowerName]);
                if ($lowerEmail !== null) {
                    $q->orWhereRaw('LOWER(client_email) = ?', [$lowerEmail]);
                }
            })
            ->with(['room:id,name', 'lawyer:id,name'])
            ->latest('starts_at')
            ->limit(10)
            ->get()
            ->map(fn (Appointment $a) => [
                'id' => $a->id,
                'title' => $a->title,
                'starts_label' => $a->starts_at?->format('d/m/Y H:i'),
                'status_label' => $a->status->label(),
                'room' => $a->room?->name,
                'lawyer' => $a->lawyer?->name,
            ]);

        $calls = IncomingCall::query()
            ->whereRaw('LOWER(caller_name) = ?', [$lowerName])
            ->with(['assignee:id,name'])
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn (IncomingCall $c) => [
                'id' => $c->id,
                'subject' => $c->subject,
                'status_label' => $c->status->label(),
                'assignee' => $c->assignee?->name,
                'created_at' => $c->created_at?->format('d/m/Y H:i'),
            ]);

        return response()->json([
            'appointments' => $appointments,
            'calls' => $calls,
        ]);
    }
}
