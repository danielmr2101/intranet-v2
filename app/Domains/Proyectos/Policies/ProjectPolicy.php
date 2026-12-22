<?php

namespace App\Domains\Proyectos\Policies;

use App\Domains\Core\Enums\UserRole;
use App\Domains\Proyectos\Models\TeamProject;
use App\Domains\Proyectos\Models\TeamTask;
use App\Models\User;

class ProjectPolicy
{
    public function viewTeam(User $user, ?int $teamId): bool
    {
        if ($user->isHrOrAdmin()) {
            return true;
        }

        if ($teamId === null) {
            return false;
        }

        return $user->team_id === $teamId || $user->ledTeams()->where('id', $teamId)->exists();
    }

    public function manageTeamProjects(User $user, ?int $teamId): bool
    {
        if ($user->isHrOrAdmin()) {
            return true;
        }

        if ($teamId === null || $user->role !== UserRole::TeamLead) {
            return false;
        }

        return $user->team_id === $teamId || $user->ledTeams()->where('id', $teamId)->exists();
    }

    public function manageProject(User $user, TeamProject $project): bool
    {
        return $this->manageTeamProjects($user, $project->team_id);
    }

    public function updateTask(User $user, TeamTask $task): bool
    {
        if ($this->manageTeamProjects($user, $task->project?->team_id)) {
            return true;
        }

        return $task->assignee_id === $user->id;
    }
}
