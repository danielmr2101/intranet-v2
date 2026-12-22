import { Badge } from '@/Components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import {
    Award,
    BarChart3,
    Briefcase,
    CalendarClock,
    CalendarDays,
    Car,
    Contact,
    FileText,
    FolderKanban,
    FolderOpen,
    Home,
    MessageSquare,
    PhoneIncoming,
    Receipt,
    Search,
    User,
    Users,
} from 'lucide-react';
import { ComponentType, useEffect, useMemo, useState } from 'react';

interface SearchResult {
    type: string;
    type_label: string;
    title: string;
    subtitle: string;
    href: string;
}

const MODULE_ITEMS: { title: string; subtitle: string; href: string; icon: ComponentType<{ className?: string }> }[] = [
    { title: 'Inicio', subtitle: 'Dashboard operativo', href: '/', icon: Home },
    { title: 'Agenda y Salas', subtitle: 'Citas y disponibilidad', href: '/agenda', icon: CalendarDays },
    { title: 'Mi Equipo (Gantt)', subtitle: 'Proyectos, actividades y metas', href: '/mi-equipo', icon: FolderKanban },
    { title: 'Cartera de Clientes', subtitle: 'VIP, preferencias y felicitaciones', href: '/clientes', icon: Contact },
    { title: 'Recepción y Ruleta', subtitle: 'Llamadas y notas', href: '/recepcion', icon: PhoneIncoming },
    { title: 'Documentos', subtitle: 'Repositorio y versiones', href: '/documentos', icon: FolderOpen },
    { title: 'Vacaciones y Permisos', subtitle: 'Saldo y aprobaciones', href: '/vacaciones', icon: CalendarClock },
    { title: 'Viáticos', subtitle: 'Comprobación PDF/XML', href: '/viaticos', icon: Receipt },
    { title: 'Flotilla', subtitle: 'Disposición de vehículos', href: '/flotilla', icon: Car },
    { title: 'Chat Interno', subtitle: 'Canales y mensajes directos', href: '/chat', icon: MessageSquare },
    { title: 'Empleado del Mes', subtitle: 'Votación mensual', href: '/empleado-del-mes', icon: Award },
    { title: 'Directorio y Organigrama', subtitle: 'Colaboradores y jerarquía', href: '/directorio', icon: Users },
    { title: 'Equipos', subtitle: 'Equipos de abogados', href: '/equipos', icon: Briefcase },
    { title: 'Reportes y Analítica', subtitle: 'Métricas y exportación', href: '/reportes', icon: BarChart3 },
];

export default function CommandPalette({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const [query, setQuery] = useState('');
    const [remoteResults, setRemoteResults] = useState<SearchResult[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                onOpenChange(!open);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onOpenChange]);

    useEffect(() => {
        if (!open) {
            setQuery('');
            setRemoteResults([]);
            return;
        }
    }, [open]);

    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setRemoteResults([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        const timer = window.setTimeout(async () => {
            try {
                const res = await fetch(`/buscar?q=${encodeURIComponent(trimmed)}`, {
                    headers: { Accept: 'application/json' },
                });
                if (res.ok) {
                    const data = await res.json();
                    setRemoteResults(data.results ?? []);
                }
            } finally {
                setLoading(false);
            }
        }, 200);

        return () => window.clearTimeout(timer);
    }, [query]);

    const filteredModules = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return MODULE_ITEMS.slice(0, 6);
        return MODULE_ITEMS.filter(
            (m) => m.title.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q)
        );
    }, [query]);

    const goTo = (href: string) => {
        onOpenChange(false);
        router.visit(href);
    };

    const typeIcon = (type: string) => {
        switch (type) {
            case 'client':
                return Contact;
            case 'user':
                return User;
            case 'project':
                return FolderKanban;
            default:
                return FileText;
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg p-0 overflow-hidden gap-0">
                <DialogHeader className="sr-only">
                    <DialogTitle>Buscador Global</DialogTitle>
                </DialogHeader>
                <div className="flex items-center border-b border-border px-3">
                    <Search className="h-4 w-4 text-muted-foreground shrink-0" />
                    <Input
                        type="search"
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Buscar módulos, clientes, colaboradores, proyectos o documentos..."
                        className="border-0 shadow-none focus-visible:ring-0 h-12 text-sm"
                    />
                </div>

                <div className="max-h-80 overflow-y-auto scrollbar-thin p-2 space-y-3">
                    {remoteResults.length > 0 && (
                        <div className="space-y-1">
                            <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Resultados en la plataforma
                            </p>
                            {remoteResults.map((item, idx) => {
                                const Icon = typeIcon(item.type);
                                return (
                                    <button
                                        key={`${item.type}-${idx}`}
                                        type="button"
                                        onClick={() => goTo(item.href)}
                                        className="w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-secondary transition-colors cursor-pointer"
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <Icon className="h-4 w-4 text-navy-800 shrink-0" />
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-foreground truncate">
                                                    {item.title}
                                                </p>
                                                <p className="text-xs text-muted-foreground truncate">
                                                    {item.subtitle}
                                                </p>
                                            </div>
                                        </div>
                                        <Badge
                                            variant={item.type_label === 'Cliente VIP' ? 'gold' : 'secondary'}
                                            className="text-[10px] shrink-0"
                                        >
                                            {item.type_label}
                                        </Badge>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {filteredModules.length > 0 && (
                        <div className="space-y-1">
                            <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Módulos
                            </p>
                            {filteredModules.map((mod) => {
                                const Icon = mod.icon;
                                return (
                                    <button
                                        key={mod.href}
                                        type="button"
                                        onClick={() => goTo(mod.href)}
                                        className={cn(
                                            'w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-secondary transition-colors cursor-pointer'
                                        )}
                                    >
                                        <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-foreground truncate">{mod.title}</p>
                                            <p className="text-xs text-muted-foreground truncate">{mod.subtitle}</p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {loading && (
                        <p className="text-xs text-muted-foreground text-center py-3">Buscando...</p>
                    )}

                    {!loading && query.trim().length >= 2 && remoteResults.length === 0 && filteredModules.length === 0 && (
                        <p className="text-xs text-muted-foreground text-center py-6">
                            Sin coincidencias para "{query}".
                        </p>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
