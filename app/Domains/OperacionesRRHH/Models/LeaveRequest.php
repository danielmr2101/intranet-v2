<?php

namespace App\Domains\OperacionesRRHH\Models;

use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Enums\LeaveType;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'type',
    'start_date',
    'end_date',
    'days_count',
    'reason',
    'status',
    'leader_id',
    'leader_reviewed_at',
    'hr_reviewer_id',
    'hr_reviewed_at',
    'rejection_reason',
])]
class LeaveRequest extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'leader_id' => 'integer',
            'hr_reviewer_id' => 'integer',
            'days_count' => 'integer',
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'leader_reviewed_at' => 'datetime',
            'hr_reviewed_at' => 'datetime',
            'type' => LeaveType::class,
            'status' => LeaveStatus::class,
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function leader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'leader_id');
    }

    public function hrReviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'hr_reviewer_id');
    }

    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('status', LeaveStatus::Approved->value);
    }
}
