<?php

namespace App\Domains\Comunicacion\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['period', 'winner_id', 'votes_count', 'published_by', 'published_at'])]
class EmployeeMonthWinner extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'winner_id' => 'integer',
            'votes_count' => 'integer',
            'published_by' => 'integer',
            'published_at' => 'datetime',
        ];
    }

    public function winner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'winner_id');
    }

    public function publishedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }
}
