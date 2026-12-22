<?php

namespace App\Domains\Agenda\Models;

use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Core\Models\Room;
use App\Domains\Core\Models\Team;
use App\Domains\Recepcion\Models\AppointmentSurvey;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'title',
    'client_name',
    'client_email',
    'client_phone',
    'room_id',
    'team_id',
    'lawyer_id',
    'created_by',
    'starts_at',
    'ends_at',
    'status',
    'notes',
    'cancellation_reason',
    'cancelled_at',
    'cancelled_by',
    'qr_token',
])]
class Appointment extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'room_id' => 'integer',
            'team_id' => 'integer',
            'lawyer_id' => 'integer',
            'created_by' => 'integer',
            'cancelled_by' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'status' => AppointmentStatus::class,
        ];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function lawyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'lawyer_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function cancelledBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    public function survey(): HasOne
    {
        return $this->hasOne(AppointmentSurvey::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->whereIn('status', AppointmentStatus::activeValues());
    }

    public function scopeOverlapping(Builder $query, CarbonInterface $startsAt, CarbonInterface $endsAt): Builder
    {
        return $query
            ->where('starts_at', '<', $endsAt)
            ->where('ends_at', '>', $startsAt);
    }
}
