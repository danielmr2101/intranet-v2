import ChatWidget from '@/Components/ChatWidget';
import CommandPalette from '@/Components/CommandPalette';
import ToastContainer from '@/Components/ToastContainer';
import { Avatar, AvatarFallback } from '@/Components/ui/avatar';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/Components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { SharedPageProps } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Award,
    BarChart3,
    Bell,
    Briefcase,
    CalendarClock,
    CalendarDays,
    Car,
    ChevronRight,
    Contact,
    Database,
    FolderKanban,
    FolderOpen,
    Home,
    LogOut,
    Menu,
    MessageSquare,
    PanelLeftClose,
    PanelLeftOpen,
    PhoneIncoming,
    Quote,
    Receipt,
    Scale,
    Search,
    ShieldCheck,
    User,
    UserCog,
    Users,
    X,
} from 'lucide-react';
import { ComponentType, PropsWithChildren, useEffect, useRef, useState } from 'react';

interface NavItem {
    label: string;
    href: string;
    icon: ComponentType<{ className?: string }>;
    badge?: number;
    active?: boolean;
}

interface NavGroup {
    heading: string;
    items: NavItem[];
}

interface AppLayoutProps extends PropsWithChildren {
    title?: string;
}

function getInitials(name?: string): string {
    if (!name) return 'U';
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

export default function AppLayout({ title, children }: AppLayoutProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [collapsed, setCollapsed] = useState<boolean>(() => {
        if (typeof window === 'undefined') return false;
        return window.localStorage.getItem('intranet.sidebar.collapsed') === '1';
    });
    const mainScrollRef = useRef<HTMLDivElement | null>(null);
    const { url, props } = usePage<SharedPageProps>();
    const pathname = url.split('?')[0];

    const toggleCollapsed = () => {
        setCollapsed((prev) => {
            const next = !prev;
            if (typeof window !== 'undefined') {
                window.localStorage.setItem('intranet.sidebar.collapsed', next ? '1' : '0');
            }
            return next;
        });
    };

    useEffect(() => {
        if (mainScrollRef.current) {
            mainScrollRef.current.scrollTop = 0;
        }
    }, [pathname]);
    const user = props.auth?.user;
    const notifications = props.notifications ?? { unread_count: 0, recent: [] };
    const flash = props.flash;

    const isHrOrAdmin = user?.role === 'super_admin' || user?.role === 'hr_admin';
    const isSuperAdmin = user?.role === 'super_admin';

    const navGroups: NavGroup[] = [
        {
            heading: 'Principal',
            items: [
                { label: 'Inicio', href: '/', icon: Home, active: url === '/' },
                {
                    label: 'Notificaciones',
                    href: '/notificaciones',
                    icon: Bell,
                    badge: notifications.unread_count > 0 ? notifications.unread_count : undefined,
                    active: url.startsWith('/notificaciones'),
                },
                { label: 'Chat', href: '/chat', icon: MessageSquare, active: url.startsWith('/chat') },
            ],
        },
        {
            heading: 'Operación',
            items: [
                { label: 'Agenda', href: '/agenda', icon: CalendarDays, active: url.startsWith('/agenda') },
                { label: 'Mi Equipo', href: '/mi-equipo', icon: FolderKanban, active: url.startsWith('/mi-equipo') },
                { label: 'Clientes', href: '/clientes', icon: Contact, active: url.startsWith('/clientes') },
                { label: 'Recepción', href: '/recepcion', icon: PhoneIncoming, active: url.startsWith('/recepcion') },
                { label: 'Documentos', href: '/documentos', icon: FolderOpen, active: url.startsWith('/documentos') },
            ],
        },
        {
            heading: 'RRHH y Flotilla',
            items: [
                {
                    label: 'Vacaciones y Permisos',
                    href: '/vacaciones',
                    icon: CalendarClock,
                    active: url.startsWith('/vacaciones'),
                },
                { label: 'Viáticos', href: '/viaticos', icon: Receipt, active: url.startsWith('/viaticos') },
                { label: 'Flotilla', href: '/flotilla', icon: Car, active: url.startsWith('/flotilla') },
                {
                    label: 'Empleado del Mes',
                    href: '/empleado-del-mes',
                    icon: Award,
                    active: url.startsWith('/empleado-del-mes'),
                },
                { label: 'Directorio', href: '/directorio', icon: Users, active: url.startsWith('/directorio') },
            ],
        },
        {
            heading: 'Administración',
            items: [
                { label: 'Equipos', href: '/equipos', icon: Briefcase, active: url.startsWith('/equipos') },
                { label: 'Frases', href: '/frases', icon: Quote, active: url.startsWith('/frases') },
                { label: 'Catálogos', href: '/catalogos', icon: Database, active: url.startsWith('/catalogos') },
                { label: 'Reportes', href: '/reportes', icon: BarChart3, active: url.startsWith('/reportes') },
                ...(isHrOrAdmin
                    ? [{ label: 'Usuarios', href: '/usuarios', icon: UserCog, active: url.startsWith('/usuarios') }]
                    : []),
                ...(isSuperAdmin
                    ? [{ label: 'Auditoría', href: '/auditoria', icon: ShieldCheck, active: url.startsWith('/auditoria') }]
                    : []),
            ],
        },
    ];

    const handleLogout = () => {
        router.post('/logout');
    };

    return (
        <div className="h-screen overflow-hidden bg-background text-foreground flex">
            {/* Mobile drawer backdrop */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-xs lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                    aria-hidden="true"
                />
            )}

            {/* Sidebar Corporativo Azul Marino */}
            <aside
                className={cn(
                    'fixed inset-y-0 left-0 z-50 bg-navy-900 text-slate-100 flex flex-col border-r border-navy-800 transition-all duration-200 ease-in-out lg:static lg:h-full lg:shrink-0 lg:translate-x-0',
                    collapsed ? 'lg:w-[72px]' : 'w-64',
                    sidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full'
                )}
            >
                <div className="h-16 px-4 flex items-center justify-between border-b border-navy-800/90 shrink-0">
                    <Link
                        href="/"
                        className={cn(
                            'flex items-center gap-2.5 font-semibold tracking-tight overflow-hidden',
                            collapsed && 'lg:justify-center lg:w-full'
                        )}
                    >
                        <span className="h-8 w-8 shrink-0 rounded-lg bg-gold-500 text-navy-950 flex items-center justify-center shadow-xs">
                            <Scale className="h-4 w-4" />
                        </span>
                        <div className={cn('min-w-0', collapsed && 'lg:hidden')}>
                            <span className="block text-sm font-bold text-white leading-tight truncate">
                                Intranet v2
                            </span>
                            <span className="block text-[10px] uppercase tracking-wider text-gold-400/90 font-medium">
                                Gestión Legal
                            </span>
                        </div>
                    </Link>
                    <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        className="lg:hidden p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-navy-800 cursor-pointer"
                        aria-label="Cerrar menú"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <nav
                    className="flex-1 overflow-y-auto scrollbar-none px-2.5 py-4 space-y-5"
                    aria-label="Navegación principal"
                >
                    {navGroups.map((group) => (
                        <div key={group.heading} className="space-y-1">
                            <p
                                className={cn(
                                    'px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400/80',
                                    collapsed && 'lg:hidden'
                                )}
                            >
                                {group.heading}
                            </p>
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.label}
                                        href={item.href}
                                        title={collapsed ? item.label : undefined}
                                        onClick={() => setSidebarOpen(false)}
                                        className={cn(
                                            'group relative flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                                            collapsed && 'lg:justify-center lg:px-2',
                                            item.active
                                                ? 'bg-navy-800 text-white shadow-xs'
                                                : 'text-slate-300 hover:bg-navy-800/60 hover:text-white'
                                        )}
                                    >
                                        {item.active && (
                                            <span
                                                aria-hidden="true"
                                                className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-gold-400"
                                            />
                                        )}
                                        <span className="flex items-center gap-2.5 min-w-0">
                                            <Icon
                                                className={cn(
                                                    'h-4 w-4 shrink-0 transition-colors',
                                                    item.active
                                                        ? 'text-gold-400'
                                                        : 'text-slate-400 group-hover:text-slate-200'
                                                )}
                                            />
                                            <span className={cn('truncate', collapsed && 'lg:hidden')}>
                                                {item.label}
                                            </span>
                                        </span>
                                        {item.badge !== undefined && (
                                            <span
                                                className={cn(
                                                    'ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1.5 text-[10px] font-bold text-navy-950 tabular-nums',
                                                    collapsed && 'lg:hidden'
                                                )}
                                            >
                                                {item.badge}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                {user && (
                    <div className="p-3 border-t border-navy-800/90 shrink-0">
                        <Link
                            href="/perfil"
                            title={collapsed ? `${user.name} · Mi perfil` : undefined}
                            className={cn(
                                'flex items-center gap-2.5 rounded-lg p-2 hover:bg-navy-800/70 transition-colors',
                                collapsed && 'lg:justify-center'
                            )}
                        >
                            <Avatar className="h-8 w-8 border-navy-700 shrink-0">
                                <AvatarFallback className="bg-navy-700 text-gold-300 text-xs font-bold">
                                    {getInitials(user.name)}
                                </AvatarFallback>
                            </Avatar>
                            <div className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
                                <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                                <p className="text-[11px] text-slate-400 truncate">{user.role_label}</p>
                            </div>
                        </Link>
                    </div>
                )}
            </aside>

            {/* Main column */}
            <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
                <header className="h-16 shrink-0 bg-card/95 backdrop-blur-xs border-b border-border px-4 sm:px-6 flex items-center justify-between z-30">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden -ml-2 text-muted-foreground"
                            aria-label="Abrir menú"
                        >
                            <Menu className="h-5 w-5" />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={toggleCollapsed}
                            className="hidden lg:inline-flex text-muted-foreground"
                            aria-label={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
                        >
                            {collapsed ? (
                                <PanelLeftOpen className="h-4 w-4" />
                            ) : (
                                <PanelLeftClose className="h-4 w-4" />
                            )}
                        </Button>

                        <div className="flex items-center gap-1.5 text-sm min-w-0">
                            <Link
                                href="/"
                                className="hidden sm:inline text-muted-foreground hover:text-foreground transition-colors"
                            >
                                Intranet
                            </Link>
                            <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                            <h1 className="text-base font-semibold text-foreground truncate">
                                {title ?? 'Inicio'}
                            </h1>
                        </div>
                    </div>

                    {user && (
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setSearchOpen(true)}
                                className="h-8 gap-2 text-xs text-muted-foreground hover:text-foreground hidden sm:inline-flex"
                            >
                                <Search className="h-3.5 w-3.5" />
                                <span>Buscar...</span>
                                <kbd className="px-1.5 py-0.5 rounded bg-secondary border border-border font-mono text-[10px]">
                                    Ctrl+K
                                </kbd>
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => setSearchOpen(true)}
                                className="sm:hidden text-muted-foreground"
                                aria-label="Buscar"
                            >
                                <Search className="h-4.5 w-4.5" />
                            </Button>
                            {/* Notificaciones */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="relative text-muted-foreground hover:text-foreground"
                                        aria-label="Notificaciones"
                                    >
                                        <Bell className="h-4.5 w-4.5" />
                                        {notifications.unread_count > 0 && (
                                            <span className="absolute top-1 right-1 h-4 min-w-4 px-1 rounded-full bg-gold-500 text-navy-950 text-[10px] font-bold flex items-center justify-center tabular-nums">
                                                {notifications.unread_count}
                                            </span>
                                        )}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-80 p-0">
                                    <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                                        <span className="text-sm font-semibold text-foreground">Notificaciones</span>
                                        {notifications.unread_count > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    router.post('/notificaciones/leer-todas', {}, { preserveScroll: true });
                                                }}
                                                className="text-xs font-medium text-navy-800 hover:underline cursor-pointer"
                                            >
                                                Marcar leídas
                                            </button>
                                        )}
                                    </div>
                                    <div className="max-h-72 overflow-y-auto divide-y divide-border">
                                        {notifications.recent.length === 0 ? (
                                            <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                                                Sin notificaciones recientes.
                                            </p>
                                        ) : (
                                            notifications.recent.map((n) => (
                                                <div
                                                    key={n.id}
                                                    className={cn(
                                                        'px-4 py-3 text-xs space-y-1',
                                                        n.read_at ? 'bg-card' : 'bg-navy-50/70'
                                                    )}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <p className="font-semibold text-foreground">{n.title}</p>
                                                        {!n.read_at && (
                                                            <span className="h-2 w-2 rounded-full bg-gold-500 mt-1 shrink-0" />
                                                        )}
                                                    </div>
                                                    <p className="text-muted-foreground">{n.message}</p>
                                                    {n.created_at && (
                                                        <p className="text-[11px] text-slate-400">{n.created_at}</p>
                                                    )}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                    <div className="border-t border-border p-1.5 bg-slate-50/60">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="w-full text-xs text-navy-800"
                                            onClick={() => router.visit('/notificaciones')}
                                        >
                                            Ver centro de notificaciones
                                        </Button>
                                    </div>
                                </DropdownMenuContent>
                            </DropdownMenu>

                            <Badge variant="gold" className="hidden md:inline-flex">
                                {user.role_label}
                            </Badge>

                            {/* Menú de Usuario */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        className="h-9 gap-2 px-2 hover:bg-secondary"
                                    >
                                        <Avatar className="h-7 w-7">
                                            <AvatarFallback className="text-[11px]">
                                                {getInitials(user.name)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <span className="hidden sm:inline text-sm font-medium text-foreground max-w-[140px] truncate">
                                            {user.name}
                                        </span>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56">
                                    <DropdownMenuLabel className="font-normal">
                                        <div className="flex flex-col space-y-0.5">
                                            <p className="text-sm font-semibold text-foreground truncate">
                                                {user.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground truncate">
                                                {user.role_label}
                                            </p>
                                        </div>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => router.visit('/perfil')}>
                                        <User className="h-4 w-4 text-muted-foreground" />
                                        <span>Mi perfil</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={handleLogout}
                                        className="text-destructive focus:text-destructive"
                                    >
                                        <LogOut className="h-4 w-4" />
                                        <span>Cerrar sesión</span>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    )}
                </header>

                <ToastContainer success={flash?.success} error={flash?.error} />

                <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />

                <div ref={mainScrollRef} className="flex-1 overflow-y-auto scroll-smooth scrollbar-thin">
                    <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
                        {children}
                    </main>
                </div>

                {user && !url.startsWith('/chat') && <ChatWidget currentUserId={user.id} />}
            </div>
        </div>
    );
}
