<?php

namespace App\Domains\Recepcion\Models;

use App\Domains\Core\Models\Team;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'team_id',
    'incoming_call_id',
    'was_available',
    'load_at_assignment',
    'assigned_at',
])]
class RouletteLog extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'team_id' => 'integer',
            'incoming_call_id' => 'integer',
            'was_available' => 'boolean',
            'load_at_assignment' => 'integer',
            'assigned_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function incomingCall(): BelongsTo
    {
        return $this->belongsTo(IncomingCall::class);
    }
}
