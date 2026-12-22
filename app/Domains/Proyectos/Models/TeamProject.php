<?php

namespace App\Domains\Proyectos\Models;

use App\Domains\Core\Models\Team;
use App\Domains\Proyectos\Enums\ProjectPriority;
use App\Domains\Proyectos\Enums\ProjectStatus;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['team_id', 'name', 'goal', 'priority', 'status', 'start_date', 'end_date', 'created_by'])]
class TeamProject extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'team_id' => 'integer',
            'priority' => ProjectPriority::class,
            'status' => ProjectStatus::class,
            'start_date' => 'date',
            'end_date' => 'date',
            'created_by' => 'integer',
        ];
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(TeamTask::class, 'project_id')->orderBy('start_date');
    }

    public function milestones(): HasMany
    {
        return $this->hasMany(TeamMilestone::class, 'project_id')->orderBy('due_date');
    }

    public function progressPercent(): int
    {
        $tasks = $this->relationLoaded('tasks') ? $this->tasks : $this->tasks()->get();

        if ($tasks->isEmpty()) {
            return $this->status === ProjectStatus::Completed ? 100 : 0;
        }

        return (int) round($tasks->avg('progress'));
    }
}
