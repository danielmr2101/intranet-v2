<?php

namespace App\Domains\Recepcion\Models;

use App\Domains\Core\Models\Team;
use App\Domains\Recepcion\Enums\CallStatus;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'caller_name',
    'caller_phone',
    'company',
    'subject',
    'notes',
    'team_id',
    'assigned_to',
    'assigned_via_roulette',
    'status',
    'created_by',
    'resolved_at',
])]
class IncomingCall extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'team_id' => 'integer',
            'assigned_to' => 'integer',
            'created_by' => 'integer',
            'assigned_via_roulette' => 'boolean',
            'status' => CallStatus::class,
            'resolved_at' => 'datetime',
        ];
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
