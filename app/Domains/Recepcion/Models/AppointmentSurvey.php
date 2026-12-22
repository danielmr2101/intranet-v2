<?php

namespace App\Domains\Recepcion\Models;

use App\Domains\Agenda\Models\Appointment;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'appointment_id',
    'overall_rating',
    'attention_rating',
    'wait_time_rating',
    'comments',
    'submitted_at',
])]
class AppointmentSurvey extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'appointment_id' => 'integer',
            'overall_rating' => 'integer',
            'attention_rating' => 'integer',
            'wait_time_rating' => 'integer',
            'submitted_at' => 'datetime',
        ];
    }

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }
}
