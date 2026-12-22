<?php

namespace App\Http\Controllers\Comunicacion;

use App\Domains\Comunicacion\Actions\CastEmployeeVoteAction;
use App\Domains\Comunicacion\Actions\PublishEmployeeWinnerAction;
use App\Domains\Comunicacion\Models\EmployeeMonthVote;
use App\Domains\Comunicacion\Models\EmployeeMonthWinner;
use App\Domains\Comunicacion\Requests\CastEmployeeVoteRequest;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeOfMonthController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $period = now()->format('Y-m');
        $canPublish = Gate::allows('manage-hr');

        $myVotes = EmployeeMonthVote::query()
            ->where('period', $period)
            ->where('voter_id', $user->id)
            ->with('candidate:id,name')
            ->get();

        $votedCandidateIds = $myVotes->pluck('candidate_id')->flip();

        $candidates = User::query()
            ->where('is_active', true)
            ->whereKeyNot($user->id)
            ->with(['team:id,name,color', 'area:id,name', 'position:id,name'])
            ->orderBy('name')
            ->get()
            ->map(fn (User $candidate): array => [
                'id' => $candidate->id,
                'name' => $candidate->name,
                'role_label' => $candidate->role->label(),
                'team' => $candidate->team ? [
                    'id' => $candidate->team->id,
                    'name' => $candidate->team->name,
                    'color' => $candidate->team->color,
                ] : null,
                'area' => $candidate->area?->name,
                'position' => $candidate->position?->name,
                'is_same_team' => $user->sameTeamAs($candidate),
                'already_voted' => $votedCandidateIds->has($candidate->id),
            ]);

        $currentWinner = EmployeeMonthWinner::query()
            ->where('period', $period)
            ->with('winner:id,name')
            ->first();

        $history = EmployeeMonthWinner::query()
            ->with(['winner:id,name', 'winner.team:id,name,color'])
            ->orderByDesc('period')
            ->limit(12)
            ->get()
            ->map(fn (EmployeeMonthWinner $w): array => [
                'id' => $w->id,
                'period' => $w->period,
                'votes_count' => $w->votes_count,
                'winner_name' => $w->winner?->name ?? 'Colaborador',
                'team' => $w->winner?->team ? [
                    'name' => $w->winner->team->name,
                    'color' => $w->winner->team->color,
                ] : null,
                'published_at' => $w->published_at?->format('d/m/Y'),
            ]);

        $leaderboard = $canPublish
            ? EmployeeMonthVote::query()
                ->where('period', $period)
                ->selectRaw('candidate_id, COUNT(*) as votes')
                ->groupBy('candidate_id')
                ->orderByDesc('votes')
                ->with('candidate:id,name')
                ->get()
                ->map(fn ($row): array => [
                    'candidate_id' => $row->candidate_id,
                    'name' => $row->candidate?->name ?? 'Colaborador',
                    'votes' => (int) $row->votes,
                ])
            : [];

        return Inertia::render('Comunicacion/EmployeeOfMonth/Index', [
            'period' => $period,
            'periodLabel' => ucfirst(now()->translatedFormat('F Y')),
            'maxVotes' => CastEmployeeVoteAction::MAX_VOTES_PER_MONTH,
            'usedVotes' => $myVotes->count(),
            'remainingVotes' => max(0, CastEmployeeVoteAction::MAX_VOTES_PER_MONTH - $myVotes->count()),
            'candidates' => $candidates,
            'currentWinner' => $currentWinner ? [
                'winner_name' => $currentWinner->winner?->name,
                'votes_count' => $currentWinner->votes_count,
            ] : null,
            'history' => $history,
            'leaderboard' => $leaderboard,
            'canPublish' => $canPublish,
        ]);
    }

    public function vote(CastEmployeeVoteRequest $request, CastEmployeeVoteAction $action): RedirectResponse
    {
        $candidate = User::query()->findOrFail($request->integer('candidate_id'));

        $action->execute(
            voter: $request->user(),
            candidate: $candidate,
            reason: $request->string('reason')->toString() ?: null,
        );

        return back()->with('success', "Voto registrado para {$candidate->name}.");
    }

    public function publishWinner(Request $request, PublishEmployeeWinnerAction $action): RedirectResponse
    {
        Gate::authorize('manage-hr');

        $winner = $action->execute($request->user());

        return back()->with('success', "Ganador del mes publicado: {$winner->winner?->name}.");
    }
}
