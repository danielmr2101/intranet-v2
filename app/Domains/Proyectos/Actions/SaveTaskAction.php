<?php

namespace App\Domains\Proyectos\Actions;

use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\Proyectos\Enums\TaskStatus;
use App\Domains\Proyectos\Models\TeamProject;
use App\Domains\Proyectos\Models\TeamTask;
use App\Models\User;

class SaveTaskAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(TeamProject $project, array $data, User $actor): TeamTask
    {
        [$status, $progress] = $this->normalizeStatusAndProgress(
            (string) $data['status'],
            (int) $data['progress'],
        );

        $task = TeamTask::query()->create([
            'project_id' => $project->id,
            'assignee_id' => $data['assignee_id'] ?? null,
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'status' => $status,
            'progress' => $progress,
            'start_date' => $data['start_date'],
            'end_date' => $data['end_date'],
            'created_by' => $actor->id,
        ]);

        $this->notifyAssignee($task, $project, $actor, null);

        return $task->fresh(['assignee']);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(TeamTask $task, array $data, User $actor): TeamTask
    {
        $previousAssigneeId = $task->assignee_id;
        [$status, $progress] = $this->normalizeStatusAndProgress(
            (string) $data['status'],
            (int) $data['progress'],
        );

        $task->update([
            'assignee_id' => $data['assignee_id'] ?? null,
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'status' => $status,
            'progress' => $progress,
            'start_date' => $data['start_date'],
            'end_date' => $data['end_date'],
        ]);

        $this->notifyAssignee($task, $task->project, $actor, $previousAssigneeId);

        return $task->fresh(['assignee']);
    }

    public function updateProgress(TeamTask $task, string $status, int $progress): TeamTask
    {
        [$normalizedStatus, $normalizedProgress] = $this->normalizeStatusAndProgress($status, $progress);

        $task->update([
            'status' => $normalizedStatus,
            'progress' => $normalizedProgress,
        ]);

        return $task->fresh(['assignee']);
    }

    /**
     * @return array{0: string, 1: int}
     */
    private function normalizeStatusAndProgress(string $status, int $progress): array
    {
        if ($status === TaskStatus::Completed->value) {
            return [$status, 100];
        }

        if ($progress >= 100) {
            return [TaskStatus::Completed->value, 100];
        }

        return [$status, max(0, min(99, $progress))];
    }

    private function notifyAssignee(TeamTask $task, ?TeamProject $project, User $actor, ?int $previousAssigneeId): void
    {
        if ($task->assignee_id === null || $task->assignee_id === $actor->id || $task->assignee_id === $previousAssigneeId) {
            return;
        }

        $assignee = User::query()->find($task->assignee_id);
        $assignee?->notify(new IntranetNotification(
            title: "Nueva actividad asignada: {$task->title}",
            message: 'Proyecto: '.($project?->name ?? 'Mi Equipo')." ({$task->start_date->format('d/m')} – {$task->end_date->format('d/m')})",
            category: 'system',
            actionUrl: '/mi-equipo',
        ));
    }
}
