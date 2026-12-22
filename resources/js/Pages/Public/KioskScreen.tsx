import { Badge } from '@/Components/ui/badge';
import { cn } from '@/lib/utils';
import { KioskAdItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import { BellRing, Clock, DoorOpen, Scale, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';

interface WaitingAppointment {
    id: number;
    client_name: string;
    status: string;
    status_label: string;
    room: string | null;
    lawyer: string | null;
    team_color: string;
    starts_label: string;
}

interface Props {
    waitingAppointments: WaitingAppointment[];
    calledAppointment: WaitingAppointment | null;
    ads: KioskAdItem[];
}

export default function KioskScreen({ waitingAppointments, calledAppointment, ads }: Props) {
    const [adIndex, setAdIndex] = useState(0);
    const [clock, setClock] = useState(() =>
        new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
    );

    useEffect(() => {
        const clockTimer = window.setInterval(() => {
            setClock(new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }));
        }, 10000);

        const syncTimer = window.setInterval(() => {
            router.reload({ only: ['waitingAppointments', 'calledAppointment', 'ads'] });
        }, 60000);

        if (window.Echo) {
            window.Echo.channel('kiosk-screen').listen('.appointment.called', () => {
                router.reload({ only: ['waitingAppointments', 'calledAppointment', 'ads'] });
            });
        }

        return () => {
            window.clearInterval(clockTimer);
            window.clearInterval(syncTimer);
            window.Echo?.leave('kiosk-screen');
        };
    }, []);

    useEffect(() => {
        if (ads.length <= 1) return;
        const adTimer = window.setInterval(() => {
            setAdIndex((prev) => (prev + 1) % ads.length);
        }, 8000);
        return () => window.clearInterval(adTimer);
    }, [ads.length]);

    const currentAd = ads[adIndex % Math.max(ads.length, 1)] ?? null;

    return (
        <>
            <Head title="Pantalla Sala de Espera" />

            <div className="min-h-screen bg-navy-950 text-white flex flex-col p-6 sm:p-8 gap-6">
                <header className="flex items-center justify-between border-b border-navy-800 pb-4">
                    <div className="flex items-center gap-3.5">
                        <span className="h-11 w-11 rounded-xl bg-gold-500 text-navy-950 flex items-center justify-center shadow-sm">
                            <Scale className="h-6 w-6" />
                        </span>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Sala de Espera</h1>
                            <p className="text-xs text-gold-300/90 uppercase tracking-widest font-medium">
                                Bienvenidos · Atención en tiempo real
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-3xl sm:text-4xl font-bold tabular-nums text-white">{clock}</p>
                        <p className="text-xs text-slate-400 capitalize">
                            {new Date().toLocaleDateString('es-MX', {
                                weekday: 'long',
                                day: 'numeric',
                                month: 'long',
                            })}
                        </p>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
                    {/* Ads / Announcements (2 cols) */}
                    <section className="lg:col-span-2 rounded-3xl bg-gradient-to-br from-navy-900 to-navy-950 border border-navy-800 p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
                        <div
                            aria-hidden="true"
                            className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold-500/5 blur-3xl"
                        />

                        {currentAd ? (
                            <div className="space-y-5 my-auto relative z-10">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gold-500/15 text-gold-300 border border-gold-500/30">
                                    Aviso Institucional
                                </span>
                                <h2 className="text-3xl sm:text-5xl font-bold leading-tight text-white">
                                    {currentAd.title}
                                </h2>
                                {currentAd.body && (
                                    <p className="text-lg sm:text-xl text-slate-300 leading-relaxed max-w-2xl">
                                        {currentAd.body}
                                    </p>
                                )}
                                {currentAd.image_url && (
                                    <img
                                        src={currentAd.image_url}
                                        alt={currentAd.title}
                                        className="max-h-72 rounded-2xl object-cover border border-navy-700"
                                    />
                                )}
                            </div>
                        ) : (
                            <div className="my-auto text-center space-y-3 relative z-10">
                                <h2 className="text-4xl font-bold text-white">Bienvenidos</h2>
                                <p className="text-lg text-slate-300">
                                    En breve será atendido por nuestro equipo legal.
                                </p>
                            </div>
                        )}

                        {ads.length > 1 && (
                            <div className="flex gap-2 pt-4 relative z-10">
                                {ads.map((ad, idx) => (
                                    <span
                                        key={ad.id}
                                        className={cn(
                                            'h-1.5 rounded-full transition-all',
                                            idx === adIndex % ads.length ? 'w-10 bg-gold-400' : 'w-2 bg-navy-700'
                                        )}
                                    />
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Live Callout + Queue (1 col) */}
                    <section className="flex flex-col gap-4">
                        <div className="rounded-3xl bg-gradient-to-br from-gold-500 to-gold-600 text-navy-950 p-6 shadow-xl space-y-2">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-navy-900">
                                <BellRing className="h-4 w-4" />
                                <span>Llamado en Vivo</span>
                            </div>
                            {calledAppointment ? (
                                <div className="space-y-1 pt-1">
                                    <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                                        {calledAppointment.client_name}
                                    </h3>
                                    <p className="text-base font-bold flex items-center gap-1.5 text-navy-900">
                                        <DoorOpen className="h-4 w-4 shrink-0" />
                                        <span>Pasar a: {calledAppointment.room ?? 'Sala asignada'}</span>
                                    </p>
                                    {calledAppointment.lawyer && (
                                        <p className="text-xs font-semibold text-navy-900/80 flex items-center gap-1.5">
                                            <UserCheck className="h-3.5 w-3.5 shrink-0" />
                                            <span>Atiende: {calledAppointment.lawyer}</span>
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <p className="text-sm font-medium text-navy-900/85 pt-1">
                                    Sin llamados activos en este momento.
                                </p>
                            )}
                        </div>

                        <div className="rounded-3xl bg-navy-900 border border-navy-800 p-5 flex-1 space-y-3">
                            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                                En Recepción / Sala ({waitingAppointments.length})
                            </h3>

                            {waitingAppointments.length === 0 ? (
                                <p className="text-sm text-slate-400 py-6 text-center">
                                    No hay visitantes en espera.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {waitingAppointments.map((item) => (
                                        <div
                                            key={item.id}
                                            className="rounded-2xl bg-navy-800/70 border border-navy-700/80 px-4 py-3 flex items-center justify-between gap-3"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-semibold text-white truncate">{item.client_name}</p>
                                                <p className="text-xs text-slate-300 truncate flex items-center gap-1.5 mt-0.5 tabular-nums">
                                                    <Clock className="h-3 w-3 text-gold-400 shrink-0" />
                                                    <span>
                                                        {item.room ?? 'Por asignar'} · {item.starts_label}
                                                    </span>
                                                </p>
                                            </div>
                                            <Badge
                                                variant={item.status === 'in_room' ? 'success' : 'gold'}
                                                className="shrink-0"
                                            >
                                                {item.status_label}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}
