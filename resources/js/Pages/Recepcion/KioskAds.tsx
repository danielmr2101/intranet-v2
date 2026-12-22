import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import AppLayout from '@/Layouts/AppLayout';
import { KioskAdItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { ExternalLink, MonitorPlay, Pause, Play, Plus, Trash2, Tv } from 'lucide-react';
import { FormEvent } from 'react';

interface Props {
    ads: KioskAdItem[];
}

export default function KioskAds({ ads }: Props) {
    const { data, setData, post, processing, errors, reset } = useForm({
        title: '',
        body: '',
        image_url: '',
        display_order: '0',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/kiosco/publicidad', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <AppLayout title="Publicidad Kiosco">
            <Head title="Publicidad Kiosco" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">
                            Publicidad de Sala de Espera
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Administra los avisos que se proyectan en la pantalla pública del kiosco.
                        </p>
                    </div>
                    <Button asChild>
                        <a href="/pantalla-sala" target="_blank" rel="noreferrer">
                            <Tv className="h-4 w-4" />
                            <span>Abrir Pantalla Kiosco</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                    </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Plus className="h-3.5 w-3.5" />
                                Nuevo Anuncio
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="ad-title">Título</Label>
                                    <Input
                                        id="ad-title"
                                        type="text"
                                        required
                                        value={data.title}
                                        onChange={(e) => setData('title', e.target.value)}
                                    />
                                    {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="ad-body">Mensaje</Label>
                                    <Textarea
                                        id="ad-body"
                                        rows={3}
                                        value={data.body}
                                        onChange={(e) => setData('body', e.target.value)}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="ad-image">URL de imagen (opcional)</Label>
                                    <Input
                                        id="ad-image"
                                        type="url"
                                        value={data.image_url}
                                        onChange={(e) => setData('image_url', e.target.value)}
                                    />
                                    {errors.image_url && (
                                        <p className="text-xs text-destructive">{errors.image_url}</p>
                                    )}
                                </div>
                                <Button type="submit" disabled={processing} className="w-full">
                                    Publicar Anuncio
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <div className="lg:col-span-2 space-y-3">
                        {ads.length === 0 ? (
                            <Card>
                                <CardContent className="p-10 text-center space-y-3">
                                    <div className="mx-auto h-11 w-11 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                                        <MonitorPlay className="h-5 w-5" />
                                    </div>
                                    <p className="text-sm font-semibold text-foreground">
                                        No hay anuncios configurados
                                    </p>
                                </CardContent>
                            </Card>
                        ) : (
                            ads.map((ad) => (
                                <Card key={ad.id}>
                                    <CardContent className="p-5 flex items-start justify-between gap-4">
                                        <div className="space-y-1.5">
                                            <Badge variant={ad.is_active ? 'success' : 'secondary'}>
                                                {ad.is_active ? 'Visible en pantalla' : 'Pausado'}
                                            </Badge>
                                            <h4 className="font-bold text-foreground">{ad.title}</h4>
                                            {ad.body && <p className="text-sm text-muted-foreground">{ad.body}</p>}
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    router.post(
                                                        `/kiosco/publicidad/${ad.id}/estado`,
                                                        {},
                                                        { preserveScroll: true }
                                                    )
                                                }
                                            >
                                                {ad.is_active ? (
                                                    <>
                                                        <Pause className="h-3.5 w-3.5" />
                                                        <span>Pausar</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Play className="h-3.5 w-3.5" />
                                                        <span>Activar</span>
                                                    </>
                                                )}
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="text-destructive border-red-200 hover:bg-red-50"
                                                onClick={() =>
                                                    router.delete(`/kiosco/publicidad/${ad.id}`, {
                                                        preserveScroll: true,
                                                    })
                                                }
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                <span>Eliminar</span>
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
