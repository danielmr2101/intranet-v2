<?php

namespace App\Http\Controllers\Agenda;

use App\Domains\Agenda\Actions\CancelAppointmentAction;
use App\Domains\Agenda\Actions\SaveAppointmentAction;
use App\Domains\Agenda\Actions\UpdateAppointmentStatusAction;
use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Agenda\Models\Appointment;
use App\Domains\Agenda\Requests\CancelAppointmentRequest;
use App\Domains\Agenda\Requests\SaveAppointmentRequest;
use App\Domains\Clientes\Models\Client;
use App\Domains\Core\Models\Room;
use App\Domains\Core\Models\Team;
use App\Domains\Core\Support\PaginationPayload;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AppointmentController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Appointment::class);

        $view = $request->string('view')->toString();
        if (! in_array($view, ['today', 'active', 'cancelled', 'calendar'], true)) {
            $view = 'today';
        }

        $user = $request->user();

        $query = Appointment::query()
            ->with(['room:id,name', 'team:id,name,color', 'lawyer:id,name', 'cancelledBy:id,name', 'survey:id,appointment_id']);

        if ($view === 'today') {
            $query->whereDate('starts_at', today())
                ->where('status', '!=', AppointmentStatus::Cancelled->value)
                ->orderBy('starts_at');
        } elseif ($view === 'active') {
            $query->active()->orderBy('starts_at');
        } elseif ($view === 'cancelled') {
            $query->where('status', AppointmentStatus::Cancelled->value)
                ->orderByDesc('cancelled_at');
        } else {
            $query->where('status', '!=', AppointmentStatus::Cancelled->value)
                ->orderBy('starts_at');
        }

        $paginator = $view === 'calendar' ? null : $query->paginate(15)->withQueryString();
        $collection = $paginator !== null ? $paginator->getCollection() : $query->get();

        $visibleClients = Client::query()
            ->visibleTo($user)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'company_name', 'phone', 'email', 'tier', 'team_id', 'preferences']);

        $clientByName = $visibleClients->keyBy(fn (Client $c) => mb_strtolower(trim($c->name)));

        $appointments = $collection->map(function (Appointment $a) use ($user, $clientByName): array {
            $matched = $clientByName->get(mb_strtolower(trim($a->client_name)));

            return [
                'id' => $a->id,
                'title' => $a->title,
                'client_name' => $a->client_name,
                'client_email' => $a->client_email,
                'client_phone' => $a->client_phone,
                'room_id' => $a->room_id,
                'team_id' => $a->team_id,
                'lawyer_id' => $a->lawyer_id,
                'starts_at' => $a->starts_at?->format('Y-m-d\TH:i'),
                'ends_at' => $a->ends_at?->format('Y-m-d\TH:i'),
                'starts_label' => $a->starts_at?->format('d/m/Y H:i'),
                'ends_label' => $a->ends_at?->format('H:i'),
                'status' => $a->status->value,
                'status_label' => $a->status->label(),
                'notes' => $a->notes,
                'cancellation_reason' => $a->cancellation_reason,
                'room' => $a->room ? ['id' => $a->room->id, 'name' => $a->room->name] : null,
                'team' => $a->team ? ['id' => $a->team->id, 'name' => $a->team->name, 'color' => $a->team->color] : null,
                'lawyer' => $a->lawyer ? ['id' => $a->lawyer->id, 'name' => $a->lawyer->name] : null,
                'cancelled_by' => $a->cancelledBy ? ['id' => $a->cancelledBy->id, 'name' => $a->cancelledBy->name] : null,
                'qr_token' => $a->qr_token,
                'has_survey' => $a->survey !== null,
                'client_profile' => $matched ? [
                    'tier' => $matched->tier->value,
                    'tier_label' => $matched->tier->label(),
                    'preferences' => $matched->preferences,
                ] : null,
                'can_edit' => $user->can('update', $a),
            ];
        });

        $approvedLeaves = LeaveRequest::query()
            ->approved()
            ->whereDate('end_date', '>=', today()->toDateString())
            ->with(['user:id,name', 'user.team:id,name,color'])
            ->orderBy('start_date')
            ->get()
            ->map(fn (LeaveRequest $l): array => [
                'id' => $l->id,
                'user_name' => $l->user?->name,
                'type_label' => $l->type->label(),
                'start_date' => $l->start_date?->format('d/m/Y'),
                'end_date' => $l->end_date?->format('d/m/Y'),
            ]);

        return Inertia::render('Agenda/Index', [
            'appointments' => $appointments,
            'pagination' => $paginator !== null ? PaginationPayload::from($paginator) : null,
            'activeView' => $view,
            'approvedLeaves' => $approvedLeaves,
            'rooms' => Room::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'capacity']),
            'teams' => Team::query()->active()->orderBy('name')->get(['id', 'name', 'color']),
            'lawyers' => User::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'team_id']),
            'clients' => $visibleClients->map(fn (Client $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'phone' => $c->phone,
                'email' => $c->email,
                'team_id' => $c->team_id,
                'tier' => $c->tier->value,
                'tier_label' => $c->tier->label(),
                'preferences' => $c->preferences,
            ])->values(),
        ]);
    }

    public function store(SaveAppointmentRequest $request, SaveAppointmentAction $action): RedirectResponse
    {
        $action->execute($request->validated(), $request->user());

        return back()->with('success', 'Cita registrada correctamente.');
    }

    public function update(
        SaveAppointmentRequest $request,
        Appointment $appointment,
        SaveAppointmentAction $action,
    ): RedirectResponse {
        $action->execute($request->validated(), $request->user(), $appointment);

        return back()->with('success', 'Cita actualizada correctamente.');
    }

    public function cancel(
        CancelAppointmentRequest $request,
        Appointment $appointment,
        CancelAppointmentAction $action,
    ): RedirectResponse {
        $action->execute(
            $appointment,
            $request->string('cancellation_reason')->toString(),
            $request->user(),
        );

        return back()->with('success', 'Cita cancelada.');
    }

    public function updateStatus(
        Request $request,
        Appointment $appointment,
        UpdateAppointmentStatusAction $action,
    ): RedirectResponse {
        Gate::authorize('updateStatus', $appointment);

        $validated = $request->validate([
            'status' => ['required', Rule::in(AppointmentStatus::values())],
        ]);

        $action->execute($appointment, AppointmentStatus::from($validated['status']));

        return back()->with('success', 'Estado de la cita actualizado.');
    }
}
