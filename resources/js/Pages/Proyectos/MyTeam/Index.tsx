import ConfirmModal from '@/Components/ConfirmModal';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { Textarea } from '@/Components/ui/textarea';
import AppLayout from '@/Layouts/AppLayout';
import { cn } from '@/lib/utils';
import { SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    CalendarRange,
    Check,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Diamond,
    Flag,
    FolderKanban,
    ListChecks,
    Pencil,
    Plus,
    Target,
    Trash2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

interface TeamOption {
    id: number;
    name: string;
    color: string;
}

interface MemberOption {
    id: number;
    name: string;
    is_lead: boolean;
}

interface LeaveNotice {
    id: number;
    user_id: number;
    user_name: string;
    type_label: string;
    start_date: string;
    end_date: string;
}

interface TaskItem {
    id: number;
    project_id: number;
    title: string;
    description: string | null;
    assignee_id: number | null;
    assignee_name: string | null;
    status: string;
    status_label: string;
    progress: number;
    start_date: string;
    end_date: string;
    can_update: boolean;
}

interface MilestoneItem {
    id: number;
    project_id: number;
    title: string;
    due_date: string;
    is_completed: boolean;
}

interface ProjectItem {
    id: number;
    team_id: number;
    name: string;
    goal: string | null;
    priority: string;
    priority_label: string;
    status: string;
    status_label: string;
    start_date: string;
    end_date: string;
    progress: number;
    tasks: TaskItem[];
    milestones: MilestoneItem[];
}

interface Props {
    teams: TeamOption[];
    activeTeam: TeamOption | null;
    canManage: boolean;
    members: MemberOption[];
    approvedLeaves: LeaveNotice[];
    projects: ProjectItem[];
    summary: {
        projects_count: number;
        tasks_total: number;
        tasks_completed: number;
        milestones_total: number;
        milestones_completed: number;
        overall_progress: number;
    };
    options: {
        priorities: { value: string; label: string }[];
        project_statuses: { value: string; label: string }[];
        task_statuses: { value: string; label: string }[];
    };
}

type ScaleMode = 'week' | 'month' | 'quarter';

const SCALE_DAYS: Record<ScaleMode, number> = {
    week: 14,
    month: 30,
    quarter: 90,
};

const TASK_BAR_COLORS: Record<string, string> = {
    pending: 'bg-slate-400',
    in_progress: 'bg-navy-800',
    in_review: 'bg-gold-500',
    completed: 'bg-emerald-600',
    blocked: 'bg-red-600',
};

const TASK_BADGE_VARIANTS: Record<string, 'secondary' | 'info' | 'gold' | 'success' | 'destructive'> = {
    pending: 'secondary',
    in_progress: 'info',
    in_review: 'gold',
    completed: 'success',
    blocked: 'destructive',
};

const PRIORITY_VARIANTS: Record<string, 'destructive' | 'warning' | 'secondary'> = {
    high: 'destructive',
    medium: 'warning',
    low: 'secondary',
};

const selectClassName =
    'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function parseIsoDate(iso: string): Date {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function formatIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function diffDays(a: Date, b: Date): number {
    const msPerDay = 24 * 60 * 60 * 1000;
    const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((utcB - utcA) / msPerDay);
}

export default function MyTeamIndex({
    teams,
    activeTeam,
    canManage,
    members,
    approvedLeaves,
    projects,
    summary,
    options,
}: Props) {
    const { props } = usePage<SharedPageProps>();
    const currentUserId = props.auth?.user?.id;
    const pageErrors = (props.errors ?? {}) as Record<string, string>;

    const [viewTab, setViewTab] = useState<'gantt' | 'list'>('gantt');
    const [onlyMine, setOnlyMine] = useState(false);
    const [scale, setScale] = useState<ScaleMode>('month');
    const [windowStart, setWindowStart] = useState<Date>(() => addDays(new Date(), -5));

    // Modals
    const [projectModalOpen, setProjectModalOpen] = useState(false);
    const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
    const [taskModalProject, setTaskModalProject] = useState<ProjectItem | null>(null);
    const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
    const [milestoneProject, setMilestoneProject] = useState<ProjectItem | null>(null);
    const [progressTarget, setProgressTarget] = useState<TaskItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<{
        type: 'project' | 'task' | 'milestone';
        id: number;
        label: string;
    } | null>(null);

    const todayStr = formatIsoDate(new Date());

    const projectForm = useForm({
        team_id: activeTeam ? String(activeTeam.id) : '',
        name: '',
        goal: '',
        priority: 'medium',
        status: 'active',
        start_date: todayStr,
        end_date: formatIsoDate(addDays(new Date(), 14)),
    });

    const taskForm = useForm({
        title: '',
        description: '',
        assignee_id: '',
        status: 'pending',
        progress: '0',
        start_date: todayStr,
        end_date: formatIsoDate(addDays(new Date(), 5)),
    });

    const milestoneForm = useForm({
        title: '',
        due_date: formatIsoDate(addDays(new Date(), 7)),
    });

    const progressForm = useForm({
        status: 'in_progress',
        progress: '50',
    });

    const totalDays = SCALE_DAYS[scale];
    const windowEnd = useMemo(() => addDays(windowStart, totalDays - 1), [windowStart, totalDays]);

    const timelineDays = useMemo(() => {
        const list: Date[] = [];
        for (let i = 0; i < totalDays; i++) {
            list.push(addDays(windowStart, i));
        }
        return list;
    }, [windowStart, totalDays]);

    const todayOffsetPct = useMemo(() => {
        const offset = diffDays(windowStart, new Date());
        if (offset < 0 || offset >= totalDays) return null;
        return ((offset + 0.5) / totalDays) * 100;
    }, [windowStart, totalDays]);

    const getBarPosition = (startIso: string, endIso: string) => {
        const s = parseIsoDate(startIso);
        const e = parseIsoDate(endIso);
        const startOffset = diffDays(windowStart, s);
        const endOffset = diffDays(windowStart, e);

        if (endOffset < 0 || startOffset >= totalDays) {
            return null;
        }

        const clampedStart = Math.max(0, startOffset);
        const clampedEnd = Math.min(totalDays - 1, endOffset);
        const leftPct = (clampedStart / totalDays) * 100;
        const widthPct = ((clampedEnd - clampedStart + 1) / totalDays) * 100;

        return { leftPct, widthPct };
    };

    const getPointPosition = (dateIso: string) => {
        const offset = diffDays(windowStart, parseIsoDate(dateIso));
        if (offset < 0 || offset >= totalDays) return null;
        return ((offset + 0.5) / totalDays) * 100;
    };

    const openCreateProject = () => {
        if (!activeTeam) return;
        setEditingProject(null);
        projectForm.setData({
            team_id: String(activeTeam.id),
            name: '',
            goal: '',
            priority: 'medium',
            status: 'active',
            start_date: todayStr,
            end_date: formatIsoDate(addDays(new Date(), 14)),
        });
        setProjectModalOpen(true);
    };

    const openEditProject = (project: ProjectItem) => {
        setEditingProject(project);
        projectForm.setData({
            team_id: String(project.team_id),
            name: project.name,
            goal: project.goal ?? '',
            priority: project.priority,
            status: project.status,
            start_date: project.start_date,
            end_date: project.end_date,
        });
        setProjectModalOpen(true);
    };

    const handleProjectSubmit = (e: FormEvent) => {
        e.preventDefault();
        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                setProjectModalOpen(false);
                setEditingProject(null);
            },
        };
        if (editingProject) {
            router.put(`/mi-equipo/proyectos/${editingProject.id}`, projectForm.data, opts);
        } else {
            router.post('/mi-equipo/proyectos', projectForm.data, opts);
        }
    };

    const openCreateTask = (project: ProjectItem) => {
        setTaskModalProject(project);
        setEditingTask(null);
        taskForm.setData({
            title: '',
            description: '',
            assignee_id: members[0] ? String(members[0].id) : '',
            status: 'pending',
            progress: '0',
            start_date: project.start_date,
            end_date: project.end_date,
        });
    };

    const openEditTask = (project: ProjectItem, task: TaskItem) => {
        setTaskModalProject(project);
        setEditingTask(task);
        taskForm.setData({
            title: task.title,
            description: task.description ?? '',
            assignee_id: task.assignee_id ? String(task.assignee_id) : '',
            status: task.status,
            progress: String(task.progress),
            start_date: task.start_date,
            end_date: task.end_date,
        });
    };

    const handleTaskSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!taskModalProject) return;

        const payload = {
            ...taskForm.data,
            assignee_id: taskForm.data.assignee_id ? Number(taskForm.data.assignee_id) : null,
            progress: Number(taskForm.data.progress || 0),
        };
        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                setTaskModalProject(null);
                setEditingTask(null);
            },
        };
        if (editingTask) {
            router.put(`/mi-equipo/actividades/${editingTask.id}`, payload, opts);
        } else {
            router.post(`/mi-equipo/proyectos/${taskModalProject.id}/actividades`, payload, opts);
        }
    };

    const handleMilestoneSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!milestoneProject) return;
        router.post(`/mi-equipo/proyectos/${milestoneProject.id}/hitos`, milestoneForm.data, {
            preserveScroll: true,
            onSuccess: () => {
                milestoneForm.reset('title');
                setMilestoneProject(null);
            },
        });
    };

    const openProgressModal = (task: TaskItem) => {
        setProgressTarget(task);
        progressForm.setData({
            status: task.status,
            progress: String(task.progress),
        });
    };

    const handleProgressSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!progressTarget) return;
        router.post(
            `/mi-equipo/actividades/${progressTarget.id}/avance`,
            {
                status: progressForm.data.status,
                progress: Number(progressForm.data.progress || 0),
            },
            {
                preserveScroll: true,
                onSuccess: () => setProgressTarget(null),
            }
        );
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        const urlMap = {
            project: `/mi-equipo/proyectos/${deleteTarget.id}`,
            task: `/mi-equipo/actividades/${deleteTarget.id}`,
            milestone: `/mi-equipo/hitos/${deleteTarget.id}`,
        };
        router.delete(urlMap[deleteTarget.type], {
            preserveScroll: true,
            onFinish: () => setDeleteTarget(null),
        });
    };

    const allFlatTasks = useMemo(() => {
        return projects.flatMap((p) =>
            p.tasks
                .filter((t) => !onlyMine || t.assignee_id === currentUserId)
                .map((t) => ({ ...t, projectName: p.name }))
        );
    }, [projects, onlyMine, currentUserId]);

    return (
        <AppLayout title="Mi Equipo">
            <Head title="Mi Equipo" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-xl font-bold tracking-tight text-foreground">
                                Mi Equipo · Planificación y Gantt
                            </h2>
                            {activeTeam && (
                                <span
                                    className="px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
                                    style={{ backgroundColor: activeTeam.color }}
                                >
                                    {activeTeam.name}
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Seguimiento de proyectos, actividades por integrante, metas clave y cronograma.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {teams.length > 1 && (
                            <select
                                value={activeTeam?.id ?? ''}
                                onChange={(e) =>
                                    router.get('/mi-equipo', { team: e.target.value }, { preserveState: false })
                                }
                                className={cn(selectClassName, 'w-auto min-w-[180px]')}
                                aria-label="Seleccionar equipo"
                            >
                                {teams.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name}
                                    </option>
                                ))}
                            </select>
                        )}
                        {canManage && activeTeam && (
                            <Button type="button" onClick={openCreateProject}>
                                <Plus className="h-4 w-4" />
                                <span>Nuevo Proyecto</span>
                            </Button>
                        )}
                    </div>
                </div>

                {!activeTeam ? (
                    <Card>
                        <CardContent className="p-10 text-center space-y-2">
                            <FolderKanban className="h-9 w-9 mx-auto text-muted-foreground/60" />
                            <p className="text-sm font-semibold text-foreground">
                                No perteneces a un equipo asignado todavía
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Solicita a RRHH o Dirección que te asignen un equipo en el Directorio.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        {/* KPI Summary */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                            <Card>
                                <CardContent className="p-4 flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Proyectos</p>
                                        <p className="text-2xl font-bold tabular-nums mt-0.5">
                                            {summary.projects_count}
                                        </p>
                                    </div>
                                    <FolderKanban className="h-5 w-5 text-navy-800" />
                                </CardContent>
                            </Card>
                            <Card>
                                <CardContent className="p-4 flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Actividades</p>
                                        <p className="text-2xl font-bold tabular-nums mt-0.5">
                                            {summary.tasks_completed} / {summary.tasks_total}
                                        </p>
                                    </div>
                                    <ListChecks className="h-5 w-5 text-emerald-700" />
                                </CardContent>
                            </Card>
                            <Card>
                                <CardContent className="p-4 flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Metas / Hitos</p>
                                        <p className="text-2xl font-bold tabular-nums mt-0.5">
                                            {summary.milestones_completed} / {summary.milestones_total}
                                        </p>
                                    </div>
                                    <Flag className="h-5 w-5 text-gold-600" />
                                </CardContent>
                            </Card>
                            <Card className="border-gold-400/40 bg-gold-50/40">
                                <CardContent className="p-4 flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-accent-foreground">Avance Global</p>
                                        <p className="text-2xl font-bold text-navy-900 tabular-nums mt-0.5">
                                            {summary.overall_progress}%
                                        </p>
                                    </div>
                                    <Target className="h-5 w-5 text-gold-600" />
                                </CardContent>
                            </Card>
                        </div>

                        {/* Aviso de vacaciones del equipo */}
                        {approvedLeaves.length > 0 && (
                            <Card className="border-amber-200 bg-amber-50/70">
                                <CardContent className="p-3.5 flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 mr-1">
                                        <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                                        Ausencias del equipo:
                                    </span>
                                    {approvedLeaves.map((l) => (
                                        <Badge key={l.id} variant="warning" className="bg-white/90 font-normal">
                                            <strong>{l.user_name}</strong>: {l.start_date} – {l.end_date}
                                        </Badge>
                                    ))}
                                </CardContent>
                            </Card>
                        )}

                        {/* Tabs + Controls */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="inline-flex rounded-lg bg-secondary p-1 self-start">
                                <button
                                    type="button"
                                    onClick={() => setViewTab('gantt')}
                                    className={cn(
                                        'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer',
                                        viewTab === 'gantt'
                                            ? 'bg-card text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    )}
                                >
                                    <CalendarRange className="h-4 w-4" />
                                    <span>Cronograma Gantt</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewTab('list')}
                                    className={cn(
                                        'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer',
                                        viewTab === 'list'
                                            ? 'bg-card text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    )}
                                >
                                    <ListChecks className="h-4 w-4" />
                                    <span>Lista de Actividades</span>
                                </button>
                            </div>

                            {viewTab === 'gantt' ? (
                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
                                        {(
                                            [
                                                { key: 'week', label: '2 Sem' },
                                                { key: 'month', label: 'Mes' },
                                                { key: 'quarter', label: 'Trimestre' },
                                            ] as const
                                        ).map((s) => (
                                            <button
                                                key={s.key}
                                                type="button"
                                                onClick={() => setScale(s.key)}
                                                className={cn(
                                                    'px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors',
                                                    scale === s.key
                                                        ? 'bg-navy-900 text-white'
                                                        : 'text-muted-foreground hover:text-foreground'
                                                )}
                                            >
                                                {s.label}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="inline-flex items-center gap-1">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                setWindowStart((d) => addDays(d, -Math.ceil(totalDays / 2)))
                                            }
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setWindowStart(addDays(new Date(), -5))}
                                        >
                                            Hoy
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                setWindowStart((d) => addDays(d, Math.ceil(totalDays / 2)))
                                            }
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={onlyMine ? 'default' : 'outline'}
                                    onClick={() => setOnlyMine((v) => !v)}
                                >
                                    {onlyMine ? 'Mostrando solo mis actividades' : 'Solo mis actividades'}
                                </Button>
                            )}
                        </div>

                        {/* Content */}
                        {projects.length === 0 ? (
                            <Card>
                                <CardContent className="p-10 text-center space-y-3">
                                    <FolderKanban className="h-9 w-9 mx-auto text-muted-foreground/60" />
                                    <p className="text-sm font-semibold text-foreground">
                                        Aún no hay proyectos registrados para {activeTeam.name}
                                    </p>
                                    {canManage && (
                                        <Button type="button" size="sm" onClick={openCreateProject}>
                                            <Plus className="h-4 w-4" />
                                            <span>Crear primer proyecto</span>
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        ) : viewTab === 'gantt' ? (
                            <Card className="overflow-hidden">
                                <CardHeader className="py-3 px-4 border-b border-border bg-slate-50/70 flex flex-row items-center justify-between space-y-0">
                                    <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Ventana: {formatIsoDate(windowStart)} al {formatIsoDate(windowEnd)}
                                    </CardTitle>
                                    <div className="hidden sm:flex items-center gap-3 text-[11px] text-muted-foreground">
                                        <span className="inline-flex items-center gap-1">
                                            <span className="h-2.5 w-2.5 rounded-xs bg-navy-800" /> En curso
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" /> Completada
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <Diamond className="h-3 w-3 text-gold-600 fill-gold-400" /> Hito / Meta
                                        </span>
                                    </div>
                                </CardHeader>

                                <div className="overflow-x-auto scrollbar-thin">
                                    <div className="min-w-[860px]">
                                        {/* Timeline Header */}
                                        <div className="grid grid-cols-12 border-b border-border bg-card">
                                            <div className="col-span-4 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground border-r border-border">
                                                Proyecto / Actividad / Meta
                                            </div>
                                            <div className="col-span-8 relative flex items-center">
                                                {timelineDays.map((day, idx) => {
                                                    const showLabel =
                                                        scale === 'week' ||
                                                        (scale === 'month' && idx % 3 === 0) ||
                                                        (scale === 'quarter' && idx % 10 === 0);
                                                    const isToday = formatIsoDate(day) === todayStr;
                                                    return (
                                                        <div
                                                            key={idx}
                                                            className={cn(
                                                                'flex-1 text-center py-2 text-[10px] border-r border-border/40 last:border-r-0 tabular-nums',
                                                                isToday
                                                                    ? 'bg-gold-100/70 font-bold text-navy-900'
                                                                    : 'text-muted-foreground'
                                                            )}
                                                        >
                                                            {showLabel ? `${day.getDate()}/${day.getMonth() + 1}` : ''}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Projects & Rows */}
                                        {projects.map((project) => {
                                            const projPos = getBarPosition(project.start_date, project.end_date);
                                            return (
                                                <div key={project.id} className="border-b border-border last:border-b-0">
                                                    {/* Project Row */}
                                                    <div className="grid grid-cols-12 bg-navy-50/50 hover:bg-navy-50/80 transition-colors">
                                                        <div className="col-span-4 px-4 py-3 border-r border-border space-y-1">
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div className="min-w-0">
                                                                    <p className="text-sm font-bold text-foreground truncate">
                                                                        {project.name}
                                                                    </p>
                                                                    {project.goal && (
                                                                        <p className="text-[11px] text-muted-foreground truncate">
                                                                            Meta: {project.goal}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                                <Badge
                                                                    variant={
                                                                        PRIORITY_VARIANTS[project.priority] ??
                                                                        'secondary'
                                                                    }
                                                                    className="text-[10px] shrink-0"
                                                                >
                                                                    {project.progress}%
                                                                </Badge>
                                                            </div>
                                                            {canManage && (
                                                                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openCreateTask(project)}
                                                                        className="text-[11px] font-semibold text-navy-800 hover:underline cursor-pointer"
                                                                    >
                                                                        + Actividad
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setMilestoneProject(project)}
                                                                        className="text-[11px] font-semibold text-gold-600 hover:underline cursor-pointer"
                                                                    >
                                                                        + Meta
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openEditProject(project)}
                                                                        className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                                                                    >
                                                                        Editar
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setDeleteTarget({
                                                                                type: 'project',
                                                                                id: project.id,
                                                                                label: project.name,
                                                                            })
                                                                        }
                                                                        className="text-[11px] text-destructive hover:underline cursor-pointer"
                                                                    >
                                                                        Eliminar
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="col-span-8 relative flex items-center px-1">
                                                            {todayOffsetPct !== null && (
                                                                <div
                                                                    aria-hidden="true"
                                                                    className="absolute top-0 bottom-0 w-0.5 bg-gold-500/80 z-10"
                                                                    style={{ left: `${todayOffsetPct}%` }}
                                                                />
                                                            )}
                                                            {projPos && (
                                                                <div
                                                                    className="relative h-5 rounded-md bg-navy-900/15 border border-navy-900/30 overflow-hidden"
                                                                    style={{
                                                                        marginLeft: `${projPos.leftPct}%`,
                                                                        width: `${projPos.widthPct}%`,
                                                                    }}
                                                                    title={`${project.name}: ${project.start_date} – ${project.end_date} (${project.progress}%)`}
                                                                >
                                                                    <div
                                                                        className="h-full bg-navy-900/75"
                                                                        style={{ width: `${project.progress}%` }}
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Tasks Rows */}
                                                    {project.tasks.map((task) => {
                                                        const bar = getBarPosition(task.start_date, task.end_date);
                                                        return (
                                                            <div
                                                                key={task.id}
                                                                className="grid grid-cols-12 border-t border-border/60 hover:bg-slate-50/70 transition-colors"
                                                            >
                                                                <div className="col-span-4 pl-7 pr-3 py-2 border-r border-border flex items-center justify-between gap-2">
                                                                    <div className="min-w-0">
                                                                        <p className="text-xs font-medium text-foreground truncate">
                                                                            {task.title}
                                                                        </p>
                                                                        <p className="text-[11px] text-muted-foreground truncate">
                                                                            {task.assignee_name ?? 'Sin asignar'} ·{' '}
                                                                            {task.progress}%
                                                                        </p>
                                                                    </div>
                                                                    <div className="flex items-center gap-1 shrink-0">
                                                                        {task.can_update && (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => openProgressModal(task)}
                                                                                className="p-1 rounded hover:bg-secondary text-navy-800 cursor-pointer"
                                                                                title="Actualizar avance"
                                                                            >
                                                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                                            </button>
                                                                        )}
                                                                        {canManage && (
                                                                            <>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        openEditTask(project, task)
                                                                                    }
                                                                                    className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"
                                                                                    title="Editar actividad"
                                                                                >
                                                                                    <Pencil className="h-3 w-3" />
                                                                                </button>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        setDeleteTarget({
                                                                                            type: 'task',
                                                                                            id: task.id,
                                                                                            label: task.title,
                                                                                        })
                                                                                    }
                                                                                    className="p-1 rounded hover:bg-red-50 text-destructive cursor-pointer"
                                                                                    title="Eliminar actividad"
                                                                                >
                                                                                    <Trash2 className="h-3 w-3" />
                                                                                </button>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <div className="col-span-8 relative flex items-center px-1">
                                                                    {todayOffsetPct !== null && (
                                                                        <div
                                                                            aria-hidden="true"
                                                                            className="absolute top-0 bottom-0 w-0.5 bg-gold-500/50 z-10"
                                                                            style={{ left: `${todayOffsetPct}%` }}
                                                                        />
                                                                    )}
                                                                    {bar && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                task.can_update &&
                                                                                openProgressModal(task)
                                                                            }
                                                                            className={cn(
                                                                                'relative h-5 rounded-full overflow-hidden text-[10px] font-semibold text-white flex items-center px-2 shadow-xs transition-opacity hover:opacity-90',
                                                                                TASK_BAR_COLORS[task.status] ??
                                                                                    'bg-navy-800',
                                                                                task.can_update
                                                                                    ? 'cursor-pointer'
                                                                                    : 'cursor-default'
                                                                            )}
                                                                            style={{
                                                                                marginLeft: `${bar.leftPct}%`,
                                                                                width: `${bar.widthPct}%`,
                                                                            }}
                                                                            title={`${task.title} (${task.status_label} · ${task.progress}%)`}
                                                                        >
                                                                            <span className="truncate">
                                                                                {task.title}
                                                                            </span>
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}

                                                    {/* Milestones Rows */}
                                                    {project.milestones.map((m) => {
                                                        const ptPct = getPointPosition(m.due_date);
                                                        return (
                                                            <div
                                                                key={m.id}
                                                                className="grid grid-cols-12 border-t border-border/60 bg-gold-50/30 hover:bg-gold-50/60 transition-colors"
                                                            >
                                                                <div className="col-span-4 pl-7 pr-3 py-2 border-r border-border flex items-center justify-between gap-2">
                                                                    <div className="flex items-center gap-2 min-w-0">
                                                                        <Flag
                                                                            className={cn(
                                                                                'h-3.5 w-3.5 shrink-0',
                                                                                m.is_completed
                                                                                    ? 'text-emerald-600'
                                                                                    : 'text-gold-600'
                                                                            )}
                                                                        />
                                                                        <span
                                                                            className={cn(
                                                                                'text-xs font-medium truncate',
                                                                                m.is_completed &&
                                                                                    'line-through text-muted-foreground'
                                                                            )}
                                                                        >
                                                                            {m.title} ({m.due_date})
                                                                        </span>
                                                                    </div>
                                                                    {canManage && (
                                                                        <div className="flex items-center gap-1 shrink-0">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    router.post(
                                                                                        `/mi-equipo/hitos/${m.id}/toggle`,
                                                                                        {},
                                                                                        { preserveScroll: true }
                                                                                    )
                                                                                }
                                                                                className="p-1 rounded hover:bg-secondary text-emerald-700 cursor-pointer"
                                                                                title={
                                                                                    m.is_completed
                                                                                        ? 'Reabrir meta'
                                                                                        : 'Marcar meta cumplida'
                                                                                }
                                                                            >
                                                                                <Check className="h-3.5 w-3.5" />
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    setDeleteTarget({
                                                                                        type: 'milestone',
                                                                                        id: m.id,
                                                                                        label: m.title,
                                                                                    })
                                                                                }
                                                                                className="p-1 rounded hover:bg-red-50 text-destructive cursor-pointer"
                                                                                title="Eliminar meta"
                                                                            >
                                                                                <Trash2 className="h-3 w-3" />
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                <div className="col-span-8 relative flex items-center">
                                                                    {todayOffsetPct !== null && (
                                                                        <div
                                                                            aria-hidden="true"
                                                                            className="absolute top-0 bottom-0 w-0.5 bg-gold-500/50 z-10"
                                                                            style={{ left: `${todayOffsetPct}%` }}
                                                                        />
                                                                    )}
                                                                    {ptPct !== null && (
                                                                        <div
                                                                            className={cn(
                                                                                'absolute -translate-x-1/2 h-4 w-4 rotate-45 rounded-xs border-2 shadow-xs z-20',
                                                                                m.is_completed
                                                                                    ? 'bg-emerald-500 border-emerald-700'
                                                                                    : 'bg-gold-400 border-gold-600'
                                                                            )}
                                                                            style={{ left: `${ptPct}%` }}
                                                                            title={`Meta: ${m.title} (${m.due_date})`}
                                                                        />
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </Card>
                        ) : (
                            /* Vista Lista de Actividades */
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Actividad</TableHead>
                                        <TableHead>Proyecto</TableHead>
                                        <TableHead>Responsable</TableHead>
                                        <TableHead>Fechas</TableHead>
                                        <TableHead>Estado</TableHead>
                                        <TableHead>Avance</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {allFlatTasks.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                                                No hay actividades {onlyMine ? 'asignadas a ti' : 'registradas'}.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        allFlatTasks.map((t) => (
                                            <TableRow key={t.id}>
                                                <TableCell className="font-medium">{t.title}</TableCell>
                                                <TableCell className="text-xs text-muted-foreground">
                                                    {t.projectName}
                                                </TableCell>
                                                <TableCell className="text-xs">
                                                    {t.assignee_name ?? 'Sin asignar'}
                                                </TableCell>
                                                <TableCell className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                                                    {t.start_date} – {t.end_date}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant={TASK_BADGE_VARIANTS[t.status] ?? 'secondary'}>
                                                        {t.status_label}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-xs font-semibold tabular-nums">
                                                    {t.progress}%
                                                </TableCell>
                                                <TableCell className="text-right whitespace-nowrap space-x-1">
                                                    {t.can_update && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => openProgressModal(t)}
                                                        >
                                                            Actualizar
                                                        </Button>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        )}
                    </>
                )}
            </div>

            {/* Modal Crear / Editar Proyecto */}
            <Dialog open={projectModalOpen} onOpenChange={setProjectModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingProject ? 'Editar Proyecto' : 'Nuevo Proyecto'}</DialogTitle>
                        <DialogDescription>
                            Define el objetivo, prioridad y fechas del proyecto para tu equipo.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleProjectSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="proj-name">Nombre del proyecto</Label>
                            <Input
                                id="proj-name"
                                type="text"
                                required
                                value={projectForm.data.name}
                                onChange={(e) => projectForm.setData('name', e.target.value)}
                            />
                            {pageErrors.name && <p className="text-xs text-destructive">{pageErrors.name}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="proj-goal">Meta / Objetivo (opcional)</Label>
                            <Textarea
                                id="proj-goal"
                                rows={2}
                                value={projectForm.data.goal}
                                onChange={(e) => projectForm.setData('goal', e.target.value)}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="proj-prio">Prioridad</Label>
                                <select
                                    id="proj-prio"
                                    value={projectForm.data.priority}
                                    onChange={(e) => projectForm.setData('priority', e.target.value)}
                                    className={selectClassName}
                                >
                                    {options.priorities.map((p) => (
                                        <option key={p.value} value={p.value}>
                                            {p.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="proj-status">Estado</Label>
                                <select
                                    id="proj-status"
                                    value={projectForm.data.status}
                                    onChange={(e) => projectForm.setData('status', e.target.value)}
                                    className={selectClassName}
                                >
                                    {options.project_statuses.map((s) => (
                                        <option key={s.value} value={s.value}>
                                            {s.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="proj-start">Inicio</Label>
                                <Input
                                    id="proj-start"
                                    type="date"
                                    required
                                    value={projectForm.data.start_date}
                                    onChange={(e) => projectForm.setData('start_date', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="proj-end">Fin</Label>
                                <Input
                                    id="proj-end"
                                    type="date"
                                    required
                                    value={projectForm.data.end_date}
                                    onChange={(e) => projectForm.setData('end_date', e.target.value)}
                                />
                            </div>
                        </div>
                        {pageErrors.end_date && <p className="text-xs text-destructive">{pageErrors.end_date}</p>}
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setProjectModalOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Guardar</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Crear / Editar Actividad */}
            <Dialog open={!!taskModalProject} onOpenChange={(open) => !open && setTaskModalProject(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingTask ? 'Editar Actividad' : 'Nueva Actividad'}</DialogTitle>
                        <DialogDescription>Proyecto: {taskModalProject?.name}</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleTaskSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="task-title">Actividad</Label>
                            <Input
                                id="task-title"
                                type="text"
                                required
                                value={taskForm.data.title}
                                onChange={(e) => taskForm.setData('title', e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="task-assignee">Responsable</Label>
                            <select
                                id="task-assignee"
                                value={taskForm.data.assignee_id}
                                onChange={(e) => taskForm.setData('assignee_id', e.target.value)}
                                className={selectClassName}
                            >
                                <option value="">Sin asignar</option>
                                {members.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="task-status">Estado</Label>
                                <select
                                    id="task-status"
                                    value={taskForm.data.status}
                                    onChange={(e) => taskForm.setData('status', e.target.value)}
                                    className={selectClassName}
                                >
                                    {options.task_statuses.map((s) => (
                                        <option key={s.value} value={s.value}>
                                            {s.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="task-prog">Avance (%)</Label>
                                <Input
                                    id="task-prog"
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={taskForm.data.progress}
                                    onChange={(e) => taskForm.setData('progress', e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="task-start">Inicio</Label>
                                <Input
                                    id="task-start"
                                    type="date"
                                    required
                                    value={taskForm.data.start_date}
                                    onChange={(e) => taskForm.setData('start_date', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="task-end">Fin</Label>
                                <Input
                                    id="task-end"
                                    type="date"
                                    required
                                    value={taskForm.data.end_date}
                                    onChange={(e) => taskForm.setData('end_date', e.target.value)}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setTaskModalProject(null)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Guardar</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Nuevo Hito / Meta */}
            <Dialog open={!!milestoneProject} onOpenChange={(open) => !open && setMilestoneProject(null)}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Nuevo Hito / Meta</DialogTitle>
                        <DialogDescription>Proyecto: {milestoneProject?.name}</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleMilestoneSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="ms-title">Título del hito</Label>
                            <Input
                                id="ms-title"
                                type="text"
                                required
                                value={milestoneForm.data.title}
                                onChange={(e) => milestoneForm.setData('title', e.target.value)}
                                placeholder="Ej. Entrega de escrito inicial"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ms-date">Fecha objetivo</Label>
                            <Input
                                id="ms-date"
                                type="date"
                                required
                                value={milestoneForm.data.due_date}
                                onChange={(e) => milestoneForm.setData('due_date', e.target.value)}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setMilestoneProject(null)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Agregar Meta</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Actualizar Avance Rápido */}
            <Dialog open={!!progressTarget} onOpenChange={(open) => !open && setProgressTarget(null)}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Actualizar Avance</DialogTitle>
                        <DialogDescription>{progressTarget?.title}</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleProgressSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="prog-status">Estado</Label>
                            <select
                                id="prog-status"
                                value={progressForm.data.status}
                                onChange={(e) => progressForm.setData('status', e.target.value)}
                                className={selectClassName}
                            >
                                {options.task_statuses.map((s) => (
                                    <option key={s.value} value={s.value}>
                                        {s.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="prog-pct">Progreso ({progressForm.data.progress}%)</Label>
                            <input
                                id="prog-pct"
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={progressForm.data.progress}
                                onChange={(e) => progressForm.setData('progress', e.target.value)}
                                className="w-full accent-navy-900 cursor-pointer"
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setProgressTarget(null)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Guardar avance</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmModal
                open={deleteTarget !== null}
                title="Confirmar eliminación"
                message={deleteTarget ? `¿Eliminar "${deleteTarget.label}"?` : ''}
                confirmLabel="Eliminar"
                onConfirm={confirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppLayout>
    );
}
