import { Button } from '@/Components/ui/button';
import { Card, CardContent } from '@/Components/ui/card';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { cn } from '@/lib/utils';
import { Head, useForm } from '@inertiajs/react';
import { CheckCircle2, Scale, Star } from 'lucide-react';
import { FormEvent } from 'react';

interface Props {
    token: string;
    appointment: {
        title: string;
        client_name: string;
        lawyer_name: string | null;
        room_name: string | null;
        date_label: string | null;
    };
    alreadySubmitted: boolean;
}

export default function Survey({ token, appointment, alreadySubmitted }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        overall_rating: 5,
        attention_rating: 5,
        wait_time_rating: 5,
        comments: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post(`/encuesta/${token}`);
    };

    return (
        <>
            <Head title="Encuesta de Experiencia" />

            <div className="min-h-screen bg-background flex flex-col justify-center py-8 px-4 sm:px-6">
                <Card className="max-w-lg w-full mx-auto shadow-sm">
                    <CardContent className="p-6 sm:p-8 space-y-6">
                        <div className="text-center space-y-1.5">
                            <div className="mx-auto h-12 w-12 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center shadow-xs">
                                <Scale className="h-6 w-6" />
                            </div>
                            <h1 className="text-xl font-bold tracking-tight text-foreground pt-2">
                                Encuesta de Experiencia en Sala
                            </h1>
                            <p className="text-sm font-medium text-foreground/80">
                                {appointment.client_name} · {appointment.title}
                            </p>
                            {appointment.lawyer_name && (
                                <p className="text-xs text-muted-foreground">
                                    Atendido por {appointment.lawyer_name}
                                    {appointment.room_name ? ` · ${appointment.room_name}` : ''}
                                </p>
                            )}
                        </div>

                        {alreadySubmitted ? (
                            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-2">
                                <CheckCircle2 className="h-9 w-9 text-emerald-600 mx-auto" />
                                <p className="text-base font-bold text-emerald-900">¡Gracias por tu opinión!</p>
                                <p className="text-sm text-emerald-700">
                                    Tu respuesta fue registrada correctamente y nos ayuda a mejorar nuestro servicio.
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-5">
                                <RatingSelector
                                    label="Experiencia general"
                                    value={data.overall_rating}
                                    onChange={(v) => setData('overall_rating', v)}
                                    error={errors.overall_rating}
                                />

                                <RatingSelector
                                    label="Atención y claridad del abogado"
                                    value={data.attention_rating}
                                    onChange={(v) => setData('attention_rating', v)}
                                    error={errors.attention_rating}
                                />

                                <RatingSelector
                                    label="Tiempo de espera en recepción"
                                    value={data.wait_time_rating}
                                    onChange={(v) => setData('wait_time_rating', v)}
                                    error={errors.wait_time_rating}
                                />

                                <div className="space-y-1.5">
                                    <Label htmlFor="survey-comments">Comentarios adicionales (opcional)</Label>
                                    <Textarea
                                        id="survey-comments"
                                        rows={3}
                                        value={data.comments}
                                        onChange={(e) => setData('comments', e.target.value)}
                                        placeholder="Cuéntanos cómo podemos mejorar tu experiencia..."
                                    />
                                </div>

                                <Button type="submit" disabled={processing} className="w-full h-11 text-sm">
                                    {processing ? 'Enviando...' : 'Enviar encuesta'}
                                </Button>
                            </form>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

function RatingSelector({
    label,
    value,
    onChange,
    error,
}: {
    label: string;
    value: number;
    onChange: (val: number) => void;
    error?: string;
}) {
    return (
        <div className="space-y-2">
            <Label>{label}</Label>
            <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((score) => {
                    const active = value === score;
                    return (
                        <button
                            key={score}
                            type="button"
                            onClick={() => onChange(score)}
                            className={cn(
                                'py-2.5 rounded-xl text-sm font-bold border transition-all cursor-pointer flex items-center justify-center gap-1',
                                active
                                    ? 'bg-navy-900 text-gold-300 border-navy-900 shadow-xs'
                                    : 'bg-secondary/50 text-foreground border-border hover:bg-secondary'
                            )}
                        >
                            <span>{score}</span>
                            <Star
                                className={cn(
                                    'h-3.5 w-3.5',
                                    active ? 'fill-gold-400 text-gold-400' : 'text-muted-foreground'
                                )}
                            />
                        </button>
                    );
                })}
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
