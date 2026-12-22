import Pagination from '@/Components/Pagination';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent } from '@/Components/ui/card';
import AppLayout from '@/Layouts/AppLayout';
import { cn } from '@/lib/utils';
import { NotificationItem, PaginationMeta } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, Bell, Check, CheckCheck, Filter } from 'lucide-react';
import { useState } from 'react';

interface Props {
    items: NotificationItem[];
    pagination?: PaginationMeta;
}

const CATEGORY_LABELS: Record<string, string> = {
    system: 'Sistema',
    reception: 'Recepción',
    agenda: 'Agenda',
};

export default function NotificationsIndex({ items, pagination }: Props) {
    const [onlyUnread, setOnlyUnread] = useState(false);

    const visibleItems = onlyUnread ? items.filter((i) => !i.read_at) : items;
    const unreadCount = items.filter((i) => !i.read_at).length;

    return (
        <AppLayout title="Centro de Notificaciones">
            <Head title="Centro de Notificaciones" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Centro de Notificaciones</h2>
                        <p className="text-sm text-muted-foreground">
                            Avisos del sistema, agenda, recepción y aprobaciones.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant={onlyUnread ? 'default' : 'outline'}
                            onClick={() => setOnlyUnread((prev) => !prev)}
                        >
                            <Filter className="h-3.5 w-3.5" />
                            <span>{onlyUnread ? 'Mostrando no leídas' : `Solo no leídas (${unreadCount})`}</span>
                        </Button>

                        {unreadCount > 0 && (
                            <Button
                                type="button"
                                size="sm"
                                variant="gold"
                                onClick={() => router.post('/notificaciones/leer-todas', {}, { preserveScroll: true })}
                            >
                                <CheckCheck className="h-3.5 w-3.5" />
                                <span>Marcar todas como leídas</span>
                            </Button>
                        )}
                    </div>
                </div>

                {visibleItems.length === 0 ? (
                    <Card>
                        <CardContent className="p-10 text-center space-y-3">
                            <div className="mx-auto h-11 w-11 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                                <Bell className="h-5 w-5" />
                            </div>
                            <p className="text-sm font-semibold text-foreground">
                                No tienes notificaciones {onlyUnread ? 'sin leer' : 'registradas'}
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <Card className="divide-y divide-border overflow-hidden">
                        {visibleItems.map((item) => (
                            <div
                                key={item.id}
                                className={cn(
                                    'p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors',
                                    item.read_at ? 'bg-card' : 'bg-navy-50/60'
                                )}
                            >
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {!item.read_at && (
                                            <span className="h-2 w-2 rounded-full bg-gold-500 shrink-0" />
                                        )}
                                        <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                                        <Badge variant="secondary" className="text-[11px]">
                                            {CATEGORY_LABELS[item.category] ?? item.category}
                                        </Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground">{item.message}</p>
                                    {item.created_at && (
                                        <p className="text-xs text-muted-foreground/80">{item.created_at}</p>
                                    )}
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    {item.action_url && (
                                        <Button asChild size="sm" variant="ghost" className="text-navy-800">
                                            <Link href={item.action_url}>
                                                <span>Ir al módulo</span>
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </Link>
                                        </Button>
                                    )}
                                    {!item.read_at && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                router.post(`/notificaciones/${item.id}/leer`, {}, { preserveScroll: true })
                                            }
                                        >
                                            <Check className="h-3.5 w-3.5" />
                                            <span>Marcar leída</span>
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </Card>
                )}

                <Pagination meta={pagination} />
            </div>
        </AppLayout>
    );
}
