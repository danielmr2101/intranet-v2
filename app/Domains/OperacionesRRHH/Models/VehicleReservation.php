<?php

namespace App\Domains\OperacionesRRHH\Models;

use App\Domains\Core\Models\Vehicle;
use App\Domains\OperacionesRRHH\Enums\VehicleReservationStatus;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'vehicle_id',
    'user_id',
    'purpose',
    'destination',
    'starts_at',
    'ends_at',
    'status',
    'km_out',
    'fuel_out',
    'checked_out_at',
    'km_in',
    'fuel_in',
    'checked_in_at',
    'notes',
])]
class VehicleReservation extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'vehicle_id' => 'integer',
            'user_id' => 'integer',
            'km_out' => 'integer',
            'fuel_out' => 'integer',
            'km_in' => 'integer',
            'fuel_in' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'checked_out_at' => 'datetime',
            'checked_in_at' => 'datetime',
            'status' => VehicleReservationStatus::class,
        ];
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->whereIn('status', VehicleReservationStatus::activeValues());
    }

    public function scopeOverlapping(Builder $query, CarbonInterface $startsAt, CarbonInterface $endsAt): Builder
    {
        return $query
            ->where('starts_at', '<', $endsAt)
            ->where('ends_at', '>', $startsAt);
    }
}
