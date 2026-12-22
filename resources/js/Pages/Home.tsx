import AppLayout from '@/Layouts/AppLayout';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { MotivationalQuoteItem, SharedPageProps } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Award,
    BarChart3,
    Bell,
    Briefcase,
    Cake,
    CalendarClock,
    CalendarDays,
    Car,
    CheckSquare,
    Clock,
    Contact,
    FolderKanban,
    FolderOpen,
    ListChecks,
    MessageSquare,
    PhoneIncoming,
    Quote,
    Receipt,
    Users,
} from 'lucide-react';

interface DashboardData {
    today_appointments: {
        id: number;
        title: string;
        client_name: string;
        time_label: string | null;
        status_label: string;
        room: string | null;
    }[];
    my_tasks: {
        id: number;
        title: string;
        project_name: string | null;
        status_label: string;
        progress: number;
        end_date: string;
        is_overdue: boolean;
    }[];
    pending_approvals: {
        leaves: number;
        expenses: number;
        total: number;
    };
    today_celebrations: {
        id: number;
        name: string;
        tier_label: string;
        special_date_label: string;
        congratulated_this_year: boolean;
    }[];
}

interface Props {
    appName: string;
    modules?: string[];
    dailyQuote: MotivationalQuoteItem | null;
    dashboard?: DashboardData;
}

const moduleCards = [
    {
        title: 'Agenda y Salas',
        description: 'Programa citas, consulta disponibilidad de salas y evita empalmes.',
        href: '/agenda',
        icon: CalendarDays,
        category: 'Operación',
    },
    {
        title: 'Mi Equipo (Gantt)',
        description: 'Proyectos, actividades, metas clave y cronograma por equipo.',
        href: '/mi-equipo',
        icon: FolderKanban,
        category: 'Operación',
    },
    {
        title: 'Cartera de Clientes',
        description: 'Clientes VIP, preferencias de trato y recordatorios de felicitación.',
        href: '/clientes',
        icon: Contact,
        category: 'Operación',
    },
    {
        title: 'Recepción y Ruleta',
        description: 'Control de llamadas entrantes, notas y asignación inteligente.',
        href: '/recepcion',
        icon: PhoneIncoming,
        category: 'Operación',
    },
    {
        title: 'Repositorio Documental',
        description: 'Carpetas por equipo, control de versiones y vista previa.',
        href: '/documentos',
        icon: FolderOpen,
        category: 'Operación',
    },
    {
        title: 'Vacaciones y Permisos',
        description: 'Consulta tu saldo de días y gestiona aprobaciones jerárquicas.',
        href: '/vacaciones',
        icon: CalendarClock,
        category: 'RRHH',
    },
    {
        title: 'Viáticos y Facturas',
        description: 'Solicitudes de gastos y comprobación con archivos PDF/XML.',
        href: '/viaticos',
        icon: Receipt,
        category: 'RRHH',
    },
    {
        title: 'Disposición de Flotilla',
        description: 'Reserva de vehículos corporativos y registro de kilometraje.',
        href: '/flotilla',
        icon: Car,
        category: 'RRHH',
    },
    {
        title: 'Chat Interno',
        description: 'Canales por equipo y mensajes directos en tiempo real.',
        href: '/chat',
        icon: MessageSquare,
        category: 'Comunicación',
    },
    {
        title: 'Empleado del Mes',
        description: 'Reconoce a tus compañeros con votación mensual transparente.',
        href: '/empleado-del-mes',
        icon: Award,
        category: 'Talento',
    },
    {
        title: 'Directorio y Organigrama',
        description: 'Consulta colaboradores, áreas, puestos y mapa jerárquico.',
        href: '/directorio',
        icon: Users,
        category: 'Organización',
    },
];

function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Buenos días';
    if (hour < 19) return 'Buenas tardes';
    return 'Buenas noches';
}

function getFormattedDate(): string {
    return new Intl.DateTimeFormat('es-MX', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());
}

export default function Home({ appName, dailyQuote, dashboard }: Props) {
    const { props } = usePage<SharedPageProps>();
    const user = props.auth?.user;
    const unreadCount = props.notifications?.unread_count ?? 0;

    const todayAppointments = dashboard?.today_appointments ?? [];
    const myTasks = dashboard?.my_tasks ?? [];
    const pendingApprovals = dashboard?.pending_approvals ?? { leaves: 0, expenses: 0, total: 0 };
    const todayCelebrations = dashboard?.today_celebrations ?? [];

    return (
        <AppLayout title="Inicio">
            <Head title="Inicio" />

            <div className="space-y-6">
                {/* Cabecera de bienvenida */}
                <Card className="border-border overflow-hidden">
                    <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6 bg-gradient-to-r from-card via-card to-navy-50/60">
                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="gold">{user?.role_label ?? 'Colaborador'}</Badge>
                                <span className="text-xs text-muted-foreground capitalize">
                                    {getFormattedDate()}
                                </span>
                            </div>
                            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                                {getGreeting()}
                                {user?.name ? `, ${user.name.split(' ')[0]}` : ''}
                            </h2>
                            <p className="text-sm text-muted-foreground max-w-2xl">
                                Bienvenido a <span className="font-medium text-foreground">{appName}</span>. Aquí tienes
                                el resumen operativo del día y acceso directo a tus módulos.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            <Button asChild variant="outline">
                                <Link href="/notificaciones">
                                    <Bell className="h-4 w-4 text-navy-800" />
                                    <span>Notificaciones</span>
                                    {unreadCount > 0 && (
                                        <Badge variant="gold" className="ml-1 px-1.5 py-0 text-[10px]">
                                            {unreadCount}
                                        </Badge>
                                    )}
                                </Link>
                            </Button>
                            <Button asChild>
                                <Link href="/agenda">
                                    <CalendarDays className="h-4 w-4" />
                                    <span>Ir a Agenda</span>
                                </Link>
                            </Button>
                        </div>
                    </div>
                </Card>

                {/* KPIs operativos del día */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <Link href="/agenda" className="block">
                        <Card className="hover:border-navy-700/40 transition-colors">
                            <CardContent className="p-4 flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-muted-foreground">Citas de Hoy</p>
                                    <p className="text-2xl font-bold tabular-nums mt-0.5">
                                        {todayAppointments.length}
                                    </p>
                                </div>
                                <CalendarDays className="h-5 w-5 text-navy-800" />
                            </CardContent>
                        </Card>
                    </Link>

                    <Link href="/mi-equipo" className="block">
                        <Card className="hover:border-navy-700/40 transition-colors">
                            <CardContent className="p-4 flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-muted-foreground">Mis Actividades</p>
                                    <p className="text-2xl font-bold tabular-nums mt-0.5">{myTasks.length}</p>
                                </div>
                                <ListChecks className="h-5 w-5 text-emerald-700" />
                            </CardContent>
                        </Card>
                    </Link>

                    <Link href={pendingApprovals.leaves > 0 ? '/vacaciones' : '/viaticos'} className="block">
                        <Card className="hover:border-navy-700/40 transition-colors">
                            <CardContent className="p-4 flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-muted-foreground">Por Aprobar</p>
                                    <p className="text-2xl font-bold tabular-nums mt-0.5">
                                        {pendingApprovals.total}
                                    </p>
                                </div>
                                <CheckSquare className="h-5 w-5 text-navy-800" />
                            </CardContent>
                        </Card>
                    </Link>

                    <Link href="/clientes" className="block">
                        <Card
                            className={
                                todayCelebrations.length > 0
                                    ? 'border-gold-400/60 bg-gold-50/50 hover:border-gold-500 transition-colors'
                                    : 'hover:border-navy-700/40 transition-colors'
                            }
                        >
                            <CardContent className="p-4 flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-muted-foreground">Felicitaciones Hoy</p>
                                    <p className="text-2xl font-bold tabular-nums mt-0.5">
                                        {todayCelebrations.length}
                                    </p>
                                </div>
                                <Cake className="h-5 w-5 text-gold-600" />
                            </CardContent>
                        </Card>
                    </Link>
                </div>

                {/* Paneles Operativos en Vivo: Agenda de Hoy + Mis Actividades */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Card>
                        <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                            <div>
                                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                                    Agenda de Hoy
                                </CardTitle>
                                <CardDescription>Próximas citas programadas</CardDescription>
                            </div>
                            <Link
                                href="/agenda"
                                className="text-xs font-medium text-navy-800 hover:underline inline-flex items-center gap-1"
                            >
                                Ver todas <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </CardHeader>
                        <CardContent>
                            {todayAppointments.length === 0 ? (
                                <p className="text-xs text-muted-foreground py-4">
                                    No hay citas activas programadas para hoy.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {todayAppointments.map((a) => (
                                        <div
                                            key={a.id}
                                            className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-xs"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-semibold text-foreground truncate">{a.title}</p>
                                                <p className="text-muted-foreground truncate">
                                                    {a.client_name}
                                                    {a.room ? ` · ${a.room}` : ''}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                {a.time_label && (
                                                    <span className="inline-flex items-center gap-1 font-semibold text-foreground tabular-nums">
                                                        <Clock className="h-3 w-3 text-gold-600" />
                                                        {a.time_label}
                                                    </span>
                                                )}
                                                <Badge variant="secondary" className="text-[10px]">
                                                    {a.status_label}
                                                </Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                            <div>
                                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                                    Mis Actividades (Mi Equipo)
                                </CardTitle>
                                <CardDescription>Tareas pendientes asignadas</CardDescription>
                            </div>
                            <Link
                                href="/mi-equipo"
                                className="text-xs font-medium text-navy-800 hover:underline inline-flex items-center gap-1"
                            >
                                Ir al Gantt <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </CardHeader>
                        <CardContent>
                            {myTasks.length === 0 ? (
                                <p className="text-xs text-muted-foreground py-4">
                                    No tienes actividades pendientes en Mi Equipo.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {myTasks.map((t) => (
                                        <div
                                            key={t.id}
                                            className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-xs"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-semibold text-foreground truncate">{t.title}</p>
                                                <p className="text-muted-foreground truncate">
                                                    {t.project_name ?? 'Proyecto'} · Vence {t.end_date}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                {t.is_overdue && (
                                                    <Badge variant="destructive" className="text-[10px]">
                                                        Vencida
                                                    </Badge>
                                                )}
                                                <Badge variant="info" className="text-[10px] tabular-nums">
                                                    {t.progress}%
                                                </Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Frase del día + Gestión */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <Card className="lg:col-span-2 bg-navy-900 text-white border-navy-800 relative overflow-hidden">
                        <div
                            aria-hidden="true"
                            className="absolute right-0 top-0 h-40 w-40 rounded-full bg-gold-500/10 blur-2xl"
                        />
                        <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                            <div className="flex items-center gap-2">
                                <span className="h-7 w-7 rounded-md bg-navy-800 border border-gold-500/30 flex items-center justify-center text-gold-400">
                                    <Quote className="h-3.5 w-3.5" />
                                </span>
                                <span className="text-xs font-semibold uppercase tracking-widest text-gold-400">
                                    Frase del Día
                                </span>
                            </div>
                            <Link
                                href="/frases"
                                className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                            >
                                Ver historial
                                <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </CardHeader>
                        <CardContent>
                            {dailyQuote ? (
                                <blockquote className="space-y-2.5">
                                    <p className="text-lg sm:text-xl font-medium leading-relaxed text-slate-100">
                                        “{dailyQuote.quote}”
                                    </p>
                                    {dailyQuote.author && (
                                        <footer className="text-sm text-gold-300/90 font-medium">
                                            — {dailyQuote.author}
                                        </footer>
                                    )}
                                </blockquote>
                            ) : (
                                <p className="text-sm text-slate-300">
                                    No hay frases motivacionales activas para hoy.
                                </p>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                                Gestión y Reportes
                            </CardTitle>
                            <CardDescription>Herramientas de coordinación</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <Link
                                href="/equipos"
                                className="flex items-center justify-between rounded-lg border border-border p-3 hover:bg-secondary/60 transition-colors"
                            >
                                <span className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                                    <Briefcase className="h-4 w-4 text-navy-800" />
                                    Equipos de Abogados
                                </span>
                                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                            </Link>
                            <Link
                                href="/reportes"
                                className="flex items-center justify-between rounded-lg border border-border p-3 hover:bg-secondary/60 transition-colors"
                            >
                                <span className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                                    <BarChart3 className="h-4 w-4 text-navy-800" />
                                    Métricas y Reportes
                                </span>
                                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                            </Link>
                            <Link
                                href="/perfil"
                                className="flex items-center justify-between rounded-lg border border-border p-3 hover:bg-secondary/60 transition-colors"
                            >
                                <span className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                                    <Users className="h-4 w-4 text-navy-800" />
                                    Mi Perfil y Cuenta
                                </span>
                                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                            </Link>
                        </CardContent>
                    </Card>
                </div>

                {/* Módulos Operativos */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                            Módulos de la Plataforma
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {moduleCards.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link key={item.href} href={item.href} className="group block">
                                    <Card className="h-full transition-all group-hover:border-navy-700/40 group-hover:shadow-sm">
                                        <CardHeader className="pb-3 flex flex-row items-start justify-between space-y-0">
                                            <div className="h-10 w-10 rounded-lg bg-navy-50 text-navy-900 border border-navy-100 flex items-center justify-center group-hover:bg-navy-900 group-hover:text-gold-400 transition-colors">
                                                <Icon className="h-5 w-5" />
                                            </div>
                                            <Badge variant="secondary" className="text-[11px] font-medium">
                                                {item.category}
                                            </Badge>
                                        </CardHeader>
                                        <CardContent className="space-y-2">
                                            <CardTitle className="text-base group-hover:text-navy-800 transition-colors">
                                                {item.title}
                                            </CardTitle>
                                            <p className="text-sm text-muted-foreground leading-relaxed">
                                                {item.description}
                                            </p>
                                        </CardContent>
                                    </Card>
                                </Link>
                            );
                        })}
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
