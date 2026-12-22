<?php

namespace App\Domains\OperacionesRRHH\Models;

use App\Domains\OperacionesRRHH\Enums\ExpenseStatus;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'user_id',
    'title',
    'destination',
    'departure_date',
    'return_date',
    'requested_amount',
    'approved_amount',
    'description',
    'status',
    'leader_id',
    'leader_reviewed_at',
    'hr_reviewer_id',
    'hr_reviewed_at',
    'settled_at',
    'rejection_reason',
])]
class ExpenseRequest extends Model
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
            'departure_date' => 'date:Y-m-d',
            'return_date' => 'date:Y-m-d',
            'requested_amount' => 'decimal:2',
            'approved_amount' => 'decimal:2',
            'leader_reviewed_at' => 'datetime',
            'hr_reviewed_at' => 'datetime',
            'settled_at' => 'datetime',
            'status' => ExpenseStatus::class,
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

    public function receipts(): HasMany
    {
        return $this->hasMany(ExpenseReceipt::class);
    }
}
