import ConfirmModal from '@/Components/ConfirmModal';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent } from '@/Components/ui/card';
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
import { Textarea } from '@/Components/ui/textarea';
import AppLayout from '@/Layouts/AppLayout';
import { MotivationalQuoteItem, SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Calendar, Pencil, Plus, Quote, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface Props {
    quotes: MotivationalQuoteItem[];
    canManage: boolean;
}

interface QuoteFormState {
    quote: string;
    author: string;
    scheduled_date: string;
    is_active: boolean;
}

const emptyForm: QuoteFormState = {
    quote: '',
    author: '',
    scheduled_date: '',
    is_active: true,
};

export default function QuotesIndex({ quotes, canManage }: Props) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [pendingDelete, setPendingDelete] = useState<MotivationalQuoteItem | null>(null);

    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;
    const { data, setData, errors: formErrors, processing, clearErrors } = useForm<QuoteFormState>(emptyForm);
    const errors = { ...pageErrors, ...formErrors };

    const openCreate = () => {
        setEditingId(null);
        setData(emptyForm);
        clearErrors();
        setModalOpen(true);
    };

    const openEdit = (item: MotivationalQuoteItem) => {
        setEditingId(item.id);
        clearErrors();
        setData({
            quote: item.quote,
            author: item.author ?? '',
            scheduled_date: item.scheduled_date ? String(item.scheduled_date).slice(0, 10) : '',
            is_active: item.is_active ?? true,
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        const payload = {
            quote: data.quote,
            author: data.author || null,
            scheduled_date: data.scheduled_date || null,
            is_active: data.is_active,
        };

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                setEditingId(null);
            },
        };

        if (editingId !== null) {
            router.put(`/frases/${editingId}`, payload, options);
        } else {
            router.post('/frases', payload, options);
        }
    };

    const handleDelete = (item: MotivationalQuoteItem) => {
        setPendingDelete(item);
    };

    const confirmDelete = () => {
        if (!pendingDelete) return;
        router.delete(`/frases/${pendingDelete.id}`, {
            preserveScroll: true,
            onFinish: () => setPendingDelete(null),
        });
    };

    return (
        <AppLayout title="Frases Motivacionales">
            <Head title="Frases Motivacionales" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Frases Motivacionales</h2>
                        <p className="text-sm text-muted-foreground">
                            Se muestran en el widget diario del inicio; puedes programar una fecha específica o dejar
                            rotación automática.
                        </p>
                    </div>
                    {canManage && (
                        <Button type="button" onClick={openCreate} className="shrink-0">
                            <Plus className="h-4 w-4" />
                            <span>Nueva Frase</span>
                        </Button>
                    )}
                </div>

                {quotes.length === 0 ? (
                    <Card>
                        <CardContent className="p-10 text-center space-y-3">
                            <div className="mx-auto h-11 w-11 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                                <Quote className="h-5 w-5" />
                            </div>
                            <p className="text-sm font-semibold text-foreground">No hay frases registradas</p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {quotes.map((item) => (
                            <Card key={item.id} className="flex flex-col justify-between">
                                <CardContent className="p-5 flex flex-col justify-between gap-4 h-full">
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <Badge variant={item.is_active ? 'success' : 'secondary'}>
                                                {item.is_active ? 'Activa' : 'Inactiva'}
                                            </Badge>
                                            {item.scheduled_date && (
                                                <Badge variant="info" className="tabular-nums">
                                                    <Calendar className="h-3 w-3" />
                                                    Fecha: {String(item.scheduled_date).slice(0, 10)}
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-foreground font-medium leading-relaxed">
                                            “{item.quote}”
                                        </p>
                                        {item.author && (
                                            <p className="text-sm text-muted-foreground">— {item.author}</p>
                                        )}
                                    </div>

                                    {canManage && (
                                        <div className="pt-3 border-t border-border flex justify-end gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openEdit(item)}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                                <span>Editar</span>
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="text-destructive border-red-200 hover:bg-red-50"
                                                onClick={() => handleDelete(item)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                <span>Eliminar</span>
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingId !== null ? 'Editar Frase' : 'Nueva Frase'}</DialogTitle>
                        <DialogDescription>
                            Configura el texto, autor y fecha de publicación opcional.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="quote-text">Frase motivacional</Label>
                            <Textarea
                                id="quote-text"
                                rows={3}
                                required
                                value={data.quote}
                                onChange={(e) => setData('quote', e.target.value)}
                            />
                            {errors.quote && <p className="text-xs text-destructive">{errors.quote}</p>}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="quote-author">Autor (opcional)</Label>
                                <Input
                                    id="quote-author"
                                    type="text"
                                    value={data.author}
                                    onChange={(e) => setData('author', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="quote-date">Fecha programada</Label>
                                <Input
                                    id="quote-date"
                                    type="date"
                                    value={data.scheduled_date}
                                    onChange={(e) => setData('scheduled_date', e.target.value)}
                                />
                            </div>
                        </div>

                        <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.is_active}
                                onChange={(e) => setData('is_active', e.target.checked)}
                                className="h-4 w-4 rounded border-input text-navy-900"
                            />
                            Activa
                        </label>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={processing}>
                                Guardar
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmModal
                open={pendingDelete !== null}
                title="Eliminar frase motivacional"
                message="¿Estás seguro de eliminar esta frase motivacional?"
                confirmLabel="Eliminar"
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            />
        </AppLayout>
    );
}
