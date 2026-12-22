<?php

namespace App\Domains\Comunicacion\Actions;

use App\Domains\Comunicacion\Models\EmployeeMonthVote;
use App\Domains\Comunicacion\Models\EmployeeMonthWinner;
use App\Domains\Core\Notifications\IntranetNotification;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class PublishEmployeeWinnerAction
{
    /**
     * @throws ValidationException
     */
    public function execute(User $publisher, ?string $period = null): EmployeeMonthWinner
    {
        $targetPeriod = $period ?? now()->format('Y-m');

        if (EmployeeMonthWinner::query()->where('period', $targetPeriod)->exists()) {
            throw ValidationException::withMessages([
                'period' => 'El ganador de este periodo ya fue publicado.',
            ]);
        }

        $top = EmployeeMonthVote::query()
            ->where('period', $targetPeriod)
            ->selectRaw('candidate_id, COUNT(*) as total')
            ->groupBy('candidate_id')
            ->orderByDesc('total')
            ->orderBy('candidate_id')
            ->first();

        if ($top === null) {
            throw ValidationException::withMessages([
                'period' => 'No hay votos registrados en este periodo para publicar un ganador.',
            ]);
        }

        $winner = EmployeeMonthWinner::query()->create([
            'period' => $targetPeriod,
            'winner_id' => (int) $top->candidate_id,
            'votes_count' => (int) $top->total,
            'published_by' => $publisher->id,
            'published_at' => now(),
        ]);

        /** @var User|null $winnerUser */
        $winnerUser = User::query()->find($winner->winner_id);
        $winnerUser?->notify(new IntranetNotification(
            title: '¡Felicidades! Empleado del Mes',
            message: "Fuiste elegido Empleado del Mes ({$targetPeriod}) con {$winner->votes_count} voto(s).",
            category: 'system',
            actionUrl: '/empleado-del-mes',
        ));

        return $winner->fresh(['winner']);
    }
}
