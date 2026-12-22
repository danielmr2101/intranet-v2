<?php

namespace App\Domains\Proyectos\Actions;

use App\Domains\Proyectos\Models\TeamProject;
use App\Models\User;

class SaveProjectAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, User $actor): TeamProject
    {
        return TeamProject::query()->create([
            'team_id' => $data['team_id'],
            'name' => $data['name'],
            'goal' => $data['goal'] ?? null,
            'priority' => $data['priority'],
            'status' => $data['status'],
            'start_date' => $data['start_date'],
            'end_date' => $data['end_date'],
            'created_by' => $actor->id,
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(TeamProject $project, array $data): TeamProject
    {
        $project->update([
            'name' => $data['name'],
            'goal' => $data['goal'] ?? null,
            'priority' => $data['priority'],
            'status' => $data['status'],
            'start_date' => $data['start_date'],
            'end_date' => $data['end_date'],
        ]);

        return $project->fresh();
    }
}
