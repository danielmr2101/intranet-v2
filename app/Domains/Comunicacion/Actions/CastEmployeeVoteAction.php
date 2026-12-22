<?php

namespace App\Domains\Comunicacion\Actions;

use App\Domains\Comunicacion\Models\EmployeeMonthVote;
use App\Domains\Comunicacion\Models\EmployeeMonthWinner;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CastEmployeeVoteAction
{
    public const int MAX_VOTES_PER_MONTH = 3;

    /**
     * @throws ValidationException
     */
    public function execute(User $voter, User $candidate, ?string $reason = null, ?string $period = null): EmployeeMonthVote
    {
        $targetPeriod = $period ?? now()->format('Y-m');

        if (EmployeeMonthWinner::query()->where('period', $targetPeriod)->exists()) {
            throw ValidationException::withMessages([
                'candidate_id' => 'La votación de este mes ya fue cerrada.',
            ]);
        }

        if ($voter->id === $candidate->id) {
            throw ValidationException::withMessages([
                'candidate_id' => 'No puedes votar por ti mismo.',
            ]);
        }

        if (! $candidate->is_active) {
            throw ValidationException::withMessages([
                'candidate_id' => 'Solo puedes votar por colaboradores activos.',
            ]);
        }

        if ($voter->sameTeamAs($candidate)) {
            throw ValidationException::withMessages([
                'candidate_id' => 'No puedes votar por integrantes de tu mismo equipo.',
            ]);
        }

        return DB::transaction(function () use ($voter, $candidate, $reason, $targetPeriod): EmployeeMonthVote {
            $alreadyVoted = EmployeeMonthVote::query()
                ->where('period', $targetPeriod)
                ->where('voter_id', $voter->id)
                ->where('candidate_id', $candidate->id)
                ->exists();

            if ($alreadyVoted) {
                throw ValidationException::withMessages([
                    'candidate_id' => 'Ya registraste un voto por esta persona en este mes.',
                ]);
            }

            $currentVotesCount = EmployeeMonthVote::query()
                ->where('period', $targetPeriod)
                ->where('voter_id', $voter->id)
                ->count();

            if ($currentVotesCount >= self::MAX_VOTES_PER_MONTH) {
                throw ValidationException::withMessages([
                    'candidate_id' => 'Ya alcanzaste el máximo de 3 votos para este mes.',
                ]);
            }

            return EmployeeMonthVote::query()->create([
                'period' => $targetPeriod,
                'voter_id' => $voter->id,
                'candidate_id' => $candidate->id,
                'reason' => $reason ? trim($reason) : null,
            ]);
        });
    }
}
