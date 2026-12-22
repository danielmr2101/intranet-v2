<?php

namespace App\Domains\Proyectos\Actions;

use App\Domains\Proyectos\Models\TeamMilestone;
use App\Domains\Proyectos\Models\TeamProject;

class SaveMilestoneAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(TeamProject $project, array $data): TeamMilestone
    {
        return TeamMilestone::query()->create([
            'project_id' => $project->id,
            'title' => $data['title'],
            'due_date' => $data['due_date'],
            'is_completed' => false,
        ]);
    }

    public function toggle(TeamMilestone $milestone): TeamMilestone
    {
        $completed = ! $milestone->is_completed;
        $milestone->update([
            'is_completed' => $completed,
            'completed_at' => $completed ? now() : null,
        ]);

        return $milestone->fresh();
    }
}
