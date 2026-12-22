import ConfirmModal from '@/Components/ConfirmModal';
import { Avatar, AvatarFallback } from '@/Components/ui/avatar';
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
import { Textarea } from '@/Components/ui/textarea';
import AppLayout from '@/Layouts/AppLayout';
import { SharedPageProps } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import { Award, CheckCircle2, Crown, History, Trophy, Vote } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface CandidateItem {
    id: number;
    name: string;
    role_label: string;
    team: { id: number; name: string; color: string } | null;
    area: string | null;
    position: string | null;
    is_same_team: boolean;
    already_voted: boolean;
}

interface WinnerHistoryItem {
    id: number;
    period: string;
    votes_count: number;
    winner_name: string;
    team: { name: string; color: string } | null;
    published_at: string | null;
}

interface LeaderboardItem {
    candidate_id: number;
    name: string;
    votes: number;
}

interface Props {
    period: string;
    periodLabel: string;
    maxVotes: number;
    usedVotes: number;
    remainingVotes: number;
    candidates: CandidateItem[];
    currentWinner: { winner_name: string; votes_count: number } | null;
    history: WinnerHistoryItem[];
    leaderboard: LeaderboardItem[];
    canPublish: boolean;
}

function getInitials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('');
}

export default function EmployeeOfMonthIndex({
    periodLabel,
    maxVotes,
    usedVotes,
    remainingVotes,
    candidates,
    currentWinner,
    history,
    leaderboard,
    canPublish,
}: Props) {
    const [votingCandidate, setVotingCandidate] = useState<CandidateItem | null>(null);
    const [reason, setReason] = useState('');
    const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;

    const handleVoteSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!votingCandidate) return;

        router.post(
            '/empleado-del-mes/votar',
            {
                candidate_id: votingCandidate.id,
                reason: reason || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setVotingCandidate(null);
                    setReason('');
                },
            }
        );
    };

    const handlePublish = () => {
        setPublishConfirmOpen(true);
    };

    const confirmPublish = () => {
        router.post(
            '/empleado-del-mes/publicar',
            {},
            {
                preserveScroll: true,
                onFinish: () => setPublishConfirmOpen(false),
            }
        );
    };

    return (
        <AppLayout title="Empleado del Mes">
            <Head title="Empleado del Mes" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">
                            Empleado del Mes · {periodLabel}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Máximo {maxVotes} votos por mes. No puedes votar por ti mismo ni por integrantes de tu
                            mismo equipo.
                        </p>
                    </div>

                    <Badge variant="gold" className="py-1.5 px-3 text-xs self-start sm:self-auto tabular-nums">
                        <Vote className="h-3.5 w-3.5" />
                        <span>
                            Votos disponibles: {remainingVotes} / {maxVotes} (usados: {usedVotes})
                        </span>
                    </Badge>
                </div>

                {pageErrors.candidate_id && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                        {pageErrors.candidate_id}
                    </div>
                )}

                {pageErrors.period && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                        {pageErrors.period}
                    </div>
                )}

                {currentWinner && (
                    <Card className="bg-gradient-to-r from-navy-900 via-navy-800 to-navy-900 text-white border-gold-500/40">
                        <CardContent className="p-6 flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-gold-500 text-navy-950 flex items-center justify-center shrink-0 shadow-sm">
                                <Crown className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-widest text-gold-400">
                                    Ganador Publicado · {periodLabel}
                                </p>
                                <h3 className="text-2xl font-bold mt-0.5">{currentWinner.winner_name}</h3>
                                <p className="text-sm text-slate-300 mt-0.5">
                                    Elegido con {currentWinner.votes_count} voto(s). La votación de este mes está
                                    cerrada.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    {/* Candidates */}
                    <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {candidates.map((c) => {
                            const disabled =
                                currentWinner !== null ||
                                c.is_same_team ||
                                c.already_voted ||
                                remainingVotes <= 0;

                            let statusLabel = 'Votar';
                            if (currentWinner) statusLabel = 'Cerrada';
                            else if (c.already_voted) statusLabel = 'Ya votaste';
                            else if (c.is_same_team) statusLabel = 'Mismo equipo';
                            else if (remainingVotes <= 0) statusLabel = 'Sin votos';

                            return (
                                <Card key={c.id} className="flex flex-col justify-between">
                                    <CardContent className="p-5 flex flex-col justify-between gap-4 h-full">
                                        <div className="flex items-start gap-3">
                                            <Avatar className="h-10 w-10 shrink-0">
                                                <AvatarFallback>{getInitials(c.name)}</AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <h3 className="font-bold text-foreground truncate">{c.name}</h3>
                                                    {c.team && (
                                                        <span
                                                            className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold text-white shrink-0"
                                                            style={{ backgroundColor: c.team.color }}
                                                        >
                                                            {c.team.name}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-muted-foreground">
                                                    {c.position ?? c.role_label}
                                                    {c.area ? ` · ${c.area}` : ''}
                                                </p>
                                            </div>
                                        </div>

                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={c.already_voted ? 'secondary' : 'default'}
                                            disabled={disabled}
                                            onClick={() => {
                                                setVotingCandidate(c);
                                                setReason('');
                                            }}
                                            className="w-full"
                                        >
                                            {c.already_voted ? (
                                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                            ) : (
                                                <Award className="h-3.5 w-3.5" />
                                            )}
                                            <span>{statusLabel}</span>
                                        </Button>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>

                    {/* Right Sidebar: HR Leaderboard + History */}
                    <div className="space-y-6">
                        {canPublish && (
                            <Card>
                                <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                                    <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                        <Trophy className="h-3.5 w-3.5 text-gold-600" />
                                        Conteo Actual
                                    </CardTitle>
                                    {!currentWinner && leaderboard.length > 0 && (
                                        <Button type="button" size="sm" variant="gold" onClick={handlePublish}>
                                            Publicar ganador
                                        </Button>
                                    )}
                                </CardHeader>
                                <CardContent>
                                    {leaderboard.length === 0 ? (
                                        <p className="text-xs text-muted-foreground">Aún no hay votos este mes.</p>
                                    ) : (
                                        <div className="space-y-2">
                                            {leaderboard.map((row, idx) => (
                                                <div
                                                    key={row.candidate_id}
                                                    className="flex items-center justify-between text-sm py-1.5 border-b border-border last:border-0"
                                                >
                                                    <span className="font-medium text-foreground">
                                                        {idx + 1}. {row.name}
                                                    </span>
                                                    <Badge variant="info" className="tabular-nums">
                                                        {row.votes} voto(s)
                                                    </Badge>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                    <History className="h-3.5 w-3.5" />
                                    Historial de Ganadores
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {history.length === 0 ? (
                                    <p className="text-xs text-muted-foreground">Aún no hay ganadores publicados.</p>
                                ) : (
                                    <div className="space-y-2.5">
                                        {history.map((item) => (
                                            <div
                                                key={item.id}
                                                className="rounded-lg bg-secondary/40 border border-border p-3 flex items-center justify-between gap-2"
                                            >
                                                <div>
                                                    <p className="text-sm font-bold text-foreground">
                                                        {item.winner_name}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        Periodo: {item.period} · {item.votes_count} voto(s)
                                                    </p>
                                                </div>
                                                {item.team && (
                                                    <span
                                                        className="px-2 py-0.5 rounded-full text-[11px] font-semibold text-white shrink-0"
                                                        style={{ backgroundColor: item.team.color }}
                                                    >
                                                        {item.team.name}
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Modal Confirmar Voto */}
            <Dialog open={!!votingCandidate} onOpenChange={(open) => !open && setVotingCandidate(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Votar por {votingCandidate?.name}</DialogTitle>
                        <DialogDescription>
                            Puedes agregar un breve reconocimiento (opcional).
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleVoteSubmit} className="space-y-4">
                        <Textarea
                            rows={3}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Ej. Excelente apoyo y disposición en los asuntos del mes."
                        />
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setVotingCandidate(null)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Confirmar voto</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmModal
                open={publishConfirmOpen}
                title="Publicar ganador del mes"
                message="¿Publicar al ganador del mes y cerrar la votación actual?"
                confirmLabel="Publicar ganador"
                variant="primary"
                onConfirm={confirmPublish}
                onCancel={() => setPublishConfirmOpen(false)}
            />
        </AppLayout>
    );
}
