<?php

namespace App\Http\Controllers\Proyectos;

use App\Domains\Core\Actions\RecordAuditAction;
use App\Domains\Core\Models\Team;
use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Domains\Proyectos\Actions\SaveMilestoneAction;
use App\Domains\Proyectos\Actions\SaveProjectAction;
use App\Domains\Proyectos\Actions\SaveTaskAction;
use App\Domains\Proyectos\Enums\ProjectPriority;
use App\Domains\Proyectos\Enums\ProjectStatus;
use App\Domains\Proyectos\Enums\TaskStatus;
use App\Domains\Proyectos\Models\TeamMilestone;
use App\Domains\Proyectos\Models\TeamProject;
use App\Domains\Proyectos\Models\TeamTask;
use App\Domains\Proyectos\Policies\ProjectPolicy;
use App\Domains\Proyectos\Requests\SaveMilestoneRequest;
use App\Domains\Proyectos\Requests\SaveProjectRequest;
use App\Domains\Proyectos\Requests\SaveTaskRequest;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MyTeamController extends Controller
{
    public function __construct(
        private readonly ProjectPolicy $policy,
        private readonly SaveProjectAction $saveProject,
        private readonly SaveTaskAction $saveTask,
        private readonly SaveMilestoneAction $saveMilestone,
        private readonly RecordAuditAction $audit,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $isHrOrAdmin = $user->isHrOrAdmin();

        $availableTeams = $isHrOrAdmin
            ? Team::query()->active()->orderBy('name')->get(['id', 'name', 'color', 'lead_id'])
            : Team::query()
                ->active()
                ->where(function ($query) use ($user) {
                    $query->where('id', $user->team_id)
                        ->orWhere('lead_id', $user->id);
                })
                ->orderBy('name')
                ->get(['id', 'name', 'color', 'lead_id']);

        $requestedTeamId = $request->integer('team');
        $activeTeam = $requestedTeamId > 0
            ? $availableTeams->firstWhere('id', $requestedTeamId)
            : $availableTeams->first();

        if (! $activeTeam && $requestedTeamId > 0 && $isHrOrAdmin) {
            $activeTeam = Team::query()->find($requestedTeamId, ['id', 'name', 'color', 'lead_id']);
        }

        abort_if($activeTeam && ! $this->policy->viewTeam($user, $activeTeam->id), 403);

        $members = $activeTeam
            ? $activeTeam->members()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'role'])
                ->map(fn ($m) => [
                    'id' => $m->id,
                    'name' => $m->name,
                    'is_lead' => $activeTeam->lead_id === $m->id,
                ])
                ->values()
            : collect();

        $projects = $activeTeam
            ? TeamProject::query()
                ->where('team_id', $activeTeam->id)
                ->with(['tasks.assignee:id,name', 'milestones'])
                ->orderByRaw("CASE status WHEN 'active' THEN 1 WHEN 'planned' THEN 2 WHEN 'on_hold' THEN 3 ELSE 4 END")
                ->orderBy('start_date')
                ->get()
            : collect();

        $memberIds = $members->pluck('id')->all();

        $approvedLeaves = ! empty($memberIds)
            ? LeaveRequest::query()
                ->whereIn('user_id', $memberIds)
                ->where('status', LeaveStatus::Approved)
                ->where('end_date', '>=', now()->subDays(14)->toDateString())
                ->with('user:id,name')
                ->orderBy('start_date')
                ->get()
                ->map(fn (LeaveRequest $leave) => [
                    'id' => $leave->id,
                    'user_id' => $leave->user_id,
                    'user_name' => $leave->user?->name ?? 'Colaborador',
                    'type_label' => $leave->type->label(),
                    'start_date' => $leave->start_date->format('Y-m-d'),
                    'end_date' => $leave->end_date->format('Y-m-d'),
                ])
                ->values()
            : collect();

        $allTasks = $projects->flatMap(fn (TeamProject $p) => $p->tasks);
        $allMilestones = $projects->flatMap(fn (TeamProject $p) => $p->milestones);

        return Inertia::render('Proyectos/MyTeam/Index', [
            'teams' => $availableTeams->map(fn (Team $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'color' => $t->color,
            ])->values(),
            'activeTeam' => $activeTeam ? [
                'id' => $activeTeam->id,
                'name' => $activeTeam->name,
                'color' => $activeTeam->color,
            ] : null,
            'canManage' => $this->policy->manageTeamProjects($user, $activeTeam?->id),
            'members' => $members,
            'approvedLeaves' => $approvedLeaves,
            'projects' => $projects->map(fn (TeamProject $p) => [
                'id' => $p->id,
                'team_id' => $p->team_id,
                'name' => $p->name,
                'goal' => $p->goal,
                'priority' => $p->priority->value,
                'priority_label' => $p->priority->label(),
                'status' => $p->status->value,
                'status_label' => $p->status->label(),
                'start_date' => $p->start_date->format('Y-m-d'),
                'end_date' => $p->end_date->format('Y-m-d'),
                'progress' => $p->progressPercent(),
                'tasks' => $p->tasks->map(fn (TeamTask $t) => [
                    'id' => $t->id,
                    'project_id' => $t->project_id,
                    'title' => $t->title,
                    'description' => $t->description,
                    'assignee_id' => $t->assignee_id,
                    'assignee_name' => $t->assignee?->name,
                    'status' => $t->status->value,
                    'status_label' => $t->status->label(),
                    'progress' => $t->progress,
                    'start_date' => $t->start_date->format('Y-m-d'),
                    'end_date' => $t->end_date->format('Y-m-d'),
                    'can_update' => $this->policy->updateTask($user, $t),
                ])->values(),
                'milestones' => $p->milestones->map(fn (TeamMilestone $m) => [
                    'id' => $m->id,
                    'project_id' => $m->project_id,
                    'title' => $m->title,
                    'due_date' => $m->due_date->format('Y-m-d'),
                    'is_completed' => $m->is_completed,
                ])->values(),
            ])->values(),
            'summary' => [
                'projects_count' => $projects->count(),
                'tasks_total' => $allTasks->count(),
                'tasks_completed' => $allTasks->where('status', TaskStatus::Completed)->count(),
                'milestones_total' => $allMilestones->count(),
                'milestones_completed' => $allMilestones->where('is_completed', true)->count(),
                'overall_progress' => $projects->isNotEmpty()
                    ? (int) round($projects->avg(fn (TeamProject $p) => $p->progressPercent()))
                    : 0,
            ],
            'options' => [
                'priorities' => collect(ProjectPriority::cases())->map(fn ($c) => [
                    'value' => $c->value,
                    'label' => $c->label(),
                ])->values(),
                'project_statuses' => collect(ProjectStatus::cases())->map(fn ($c) => [
                    'value' => $c->value,
                    'label' => $c->label(),
                ])->values(),
                'task_statuses' => collect(TaskStatus::cases())->map(fn ($c) => [
                    'value' => $c->value,
                    'label' => $c->label(),
                ])->values(),
            ],
        ]);
    }

    public function storeProject(SaveProjectRequest $request): RedirectResponse
    {
        $teamId = (int) $request->validated('team_id');
        abort_unless($this->policy->manageTeamProjects($request->user(), $teamId), 403);

        $project = $this->saveProject->create($request->validated(), $request->user());
        $this->audit->execute($request->user(), 'projects.created', "Creó el proyecto '{$project->name}'", $project);

        return back()->with('success', 'Proyecto creado correctamente.');
    }

    public function updateProject(SaveProjectRequest $request, TeamProject $project): RedirectResponse
    {
        abort_unless($this->policy->manageProject($request->user(), $project), 403);

        $this->saveProject->update($project, $request->validated());

        return back()->with('success', 'Proyecto actualizado.');
    }

    public function destroyProject(Request $request, TeamProject $project): RedirectResponse
    {
        abort_unless($this->policy->manageProject($request->user(), $project), 403);

        $name = $project->name;
        $this->audit->execute($request->user(), 'projects.deleted', "Eliminó el proyecto '{$name}'", $project);
        $project->delete();

        return back()->with('success', 'Proyecto eliminado.');
    }

    public function storeTask(SaveTaskRequest $request, TeamProject $project): RedirectResponse
    {
        abort_unless($this->policy->manageProject($request->user(), $project), 403);

        $this->saveTask->create($project, $request->validated(), $request->user());

        return back()->with('success', 'Actividad agregada al cronograma.');
    }

    public function updateTask(SaveTaskRequest $request, TeamTask $task): RedirectResponse
    {
        abort_unless($this->policy->manageProject($request->user(), $task->project), 403);

        $this->saveTask->update($task, $request->validated(), $request->user());

        return back()->with('success', 'Actividad actualizada.');
    }

    public function updateTaskProgress(Request $request, TeamTask $task): RedirectResponse
    {
        abort_unless($this->policy->updateTask($request->user(), $task), 403);

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:pending,in_progress,in_review,completed,blocked'],
            'progress' => ['required', 'integer', 'min:0', 'max:100'],
        ]);

        $this->saveTask->updateProgress($task, $validated['status'], (int) $validated['progress']);

        return back()->with('success', 'Avance actualizado.');
    }

    public function destroyTask(Request $request, TeamTask $task): RedirectResponse
    {
        abort_unless($this->policy->manageProject($request->user(), $task->project), 403);

        $task->delete();

        return back()->with('success', 'Actividad eliminada.');
    }

    public function storeMilestone(SaveMilestoneRequest $request, TeamProject $project): RedirectResponse
    {
        abort_unless($this->policy->manageProject($request->user(), $project), 403);

        $this->saveMilestone->create($project, $request->validated());

        return back()->with('success', 'Hito / meta agregado.');
    }

    public function toggleMilestone(Request $request, TeamMilestone $milestone): RedirectResponse
    {
        abort_unless($this->policy->manageProject($request->user(), $milestone->project), 403);

        $this->saveMilestone->toggle($milestone);

        return back()->with('success', 'Estado de meta actualizado.');
    }

    public function destroyMilestone(Request $request, TeamMilestone $milestone): RedirectResponse
    {
        abort_unless($this->policy->manageProject($request->user(), $milestone->project), 403);

        $milestone->delete();

        return back()->with('success', 'Hito eliminado.');
    }
}
