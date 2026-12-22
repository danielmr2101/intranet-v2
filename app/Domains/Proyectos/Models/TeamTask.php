<?php

namespace App\Domains\Proyectos\Models;

use App\Domains\Proyectos\Enums\TaskStatus;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['project_id', 'assignee_id', 'title', 'description', 'status', 'progress', 'start_date', 'end_date', 'created_by'])]
class TeamTask extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'project_id' => 'integer',
            'assignee_id' => 'integer',
            'status' => TaskStatus::class,
            'progress' => 'integer',
            'start_date' => 'date',
            'end_date' => 'date',
            'created_by' => 'integer',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(TeamProject::class, 'project_id');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assignee_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
