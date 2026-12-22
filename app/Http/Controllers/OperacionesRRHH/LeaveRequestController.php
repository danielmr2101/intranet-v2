<?php

namespace App\Http\Controllers\OperacionesRRHH;

use App\Domains\OperacionesRRHH\Actions\ApproveLeaveRequestAction;
use App\Domains\OperacionesRRHH\Actions\CreateLeaveRequestAction;
use App\Domains\OperacionesRRHH\Actions\RejectLeaveRequestAction;
use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Enums\LeaveType;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Domains\OperacionesRRHH\Requests\RejectLeaveRequest;
use App\Domains\OperacionesRRHH\Requests\StoreLeaveRequest;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class LeaveRequestController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $myRequests = LeaveRequest::query()
            ->where('user_id', $user->id)
            ->with(['leader:id,name', 'hrReviewer:id,name'])
            ->latest()
            ->get()
            ->map(fn (LeaveRequest $r): array => $this->formatLeave($r, $user));

        $pendingApprovals = LeaveRequest::query()
            ->whereIn('status', [LeaveStatus::PendingLeader->value, LeaveStatus::PendingHr->value])
            ->with(['user:id,name,team_id', 'user.team:id,name,color', 'leader:id,name'])
            ->latest()
            ->get()
            ->filter(fn (LeaveRequest $r): bool => $user->can('approveLeader', $r) || $user->can('approveHr', $r))
            ->values()
            ->map(fn (LeaveRequest $r): array => $this->formatLeave($r, $user));

        return Inertia::render('OperacionesRRHH/Leaves/Index', [
            'vacationBalance' => $user->vacation_days_balance,
            'myRequests' => $myRequests,
            'pendingApprovals' => $pendingApprovals,
            'leaveTypes' => collect(LeaveType::cases())->map(fn (LeaveType $t): array => [
                'value' => $t->value,
                'label' => $t->label(),
            ])->values(),
        ]);
    }

    public function store(StoreLeaveRequest $request, CreateLeaveRequestAction $action): RedirectResponse
    {
        $action->execute($request->user(), $request->validated());

        return back()->with('success', 'Solicitud enviada correctamente.');
    }

    public function approve(
        Request $request,
        LeaveRequest $leaveRequest,
        ApproveLeaveRequestAction $action,
    ): RedirectResponse {
        if ($leaveRequest->status === LeaveStatus::PendingLeader) {
            Gate::authorize('approveLeader', $leaveRequest);
        } else {
            Gate::authorize('approveHr', $leaveRequest);
        }

        $action->execute($leaveRequest, $request->user());

        return back()->with('success', 'Solicitud aprobada.');
    }

    public function reject(
        RejectLeaveRequest $request,
        LeaveRequest $leaveRequest,
        RejectLeaveRequestAction $action,
    ): RedirectResponse {
        $action->execute(
            $leaveRequest,
            $request->user(),
            $request->string('rejection_reason')->toString(),
        );

        return back()->with('success', 'Solicitud rechazada.');
    }

    /**
     * @return array<string, mixed>
     */
    private function formatLeave(LeaveRequest $r, $viewer): array
    {
        return [
            'id' => $r->id,
            'type' => $r->type->value,
            'type_label' => $r->type->label(),
            'start_date' => $r->start_date?->format('d/m/Y'),
            'end_date' => $r->end_date?->format('d/m/Y'),
            'days_count' => $r->days_count,
            'reason' => $r->reason,
            'status' => $r->status->value,
            'status_label' => $r->status->label(),
            'rejection_reason' => $r->rejection_reason,
            'requester' => $r->relationLoaded('user') && $r->user ? [
                'id' => $r->user->id,
                'name' => $r->user->name,
                'team' => $r->user->relationLoaded('team') && $r->user->team ? [
                    'name' => $r->user->team->name,
                    'color' => $r->user->team->color,
                ] : null,
            ] : null,
            'can_approve' => $viewer->can('approveLeader', $r) || $viewer->can('approveHr', $r),
            'can_reject' => $viewer->can('reject', $r),
        ];
    }
}
