<?php

namespace App\Domains\Clientes\Models;

use App\Domains\Clientes\Enums\ClientTier;
use App\Domains\Clientes\Enums\ClientType;
use App\Domains\Core\Models\Team;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'team_id',
    'responsible_id',
    'name',
    'type',
    'tier',
    'company_name',
    'email',
    'phone',
    'special_date',
    'special_date_label',
    'last_congratulated_year',
    'preferences',
    'notes',
    'is_active',
    'created_by',
])]
class Client extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'team_id' => 'integer',
            'responsible_id' => 'integer',
            'type' => ClientType::class,
            'tier' => ClientTier::class,
            'special_date' => 'date',
            'last_congratulated_year' => 'integer',
            'is_active' => 'boolean',
            'created_by' => 'integer',
        ];
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function responsible(): BelongsTo
    {
        return $this->belongsTo(User::class, 'responsible_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->isHrOrAdmin() || $user->role->value === 'reception') {
            return $query;
        }

        return $query->where(function (Builder $q) use ($user) {
            $q->whereNull('team_id');
            if ($user->team_id !== null) {
                $q->orWhere('team_id', $user->team_id);
            }
            $ledIds = $user->ledTeams()->pluck('id')->all();
            if (! empty($ledIds)) {
                $q->orWhereIn('team_id', $ledIds);
            }
        });
    }

    /**
     * Days until next special_date occurrence (0 = today, null = no date).
     */
    public function daysUntilSpecialDate(?CarbonImmutable $today = null): ?int
    {
        if (! $this->special_date) {
            return null;
        }

        $today ??= CarbonImmutable::today();
        $month = (int) $this->special_date->format('m');
        $day = (int) $this->special_date->format('d');

        $next = CarbonImmutable::create($today->year, $month, min($day, CarbonImmutable::create($today->year, $month, 1)->daysInMonth));

        if ($next->lt($today)) {
            $nextYear = $today->year + 1;
            $next = CarbonImmutable::create($nextYear, $month, min($day, CarbonImmutable::create($nextYear, $month, 1)->daysInMonth));
        }

        return (int) $today->diffInDays($next);
    }
}
