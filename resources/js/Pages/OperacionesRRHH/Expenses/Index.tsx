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
import { SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Check, FileText, Plus, Receipt, Upload, XCircle } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface ReceiptItem {
    id: number;
    concept: string;
    amount: number;
    has_pdf: boolean;
    has_xml: boolean;
}

interface ExpenseItem {
    id: number;
    title: string;
    destination: string | null;
    departure_date: string;
    return_date: string;
    requested_amount: number;
    verified_amount: number;
    description: string | null;
    status: string;
    status_label: string;
    rejection_reason: string | null;
    requester: { id: number; name: string } | null;
    receipts: ReceiptItem[];
    can_approve: boolean;
    can_reject: boolean;
    can_upload_receipt: boolean;
    can_settle: boolean;
}

interface Props {
    myExpenses: ExpenseItem[];
    manageQueue: ExpenseItem[];
}

const STATUS_VARIANTS: Record<string, 'warning' | 'info' | 'success' | 'secondary' | 'destructive' | 'gold'> = {
    pending_leader: 'warning',
    pending_hr: 'info',
    approved: 'success',
    in_verification: 'gold',
    settled: 'secondary',
    rejected: 'destructive',
};

export default function ExpensesIndex({ myExpenses, manageQueue }: Props) {
    const [createOpen, setCreateOpen] = useState(false);
    const [receiptTarget, setReceiptTarget] = useState<ExpenseItem | null>(null);
    const [rejectTarget, setRejectTarget] = useState<ExpenseItem | null>(null);
    const [rejectionReason, setRejectionReason] = useState('');

    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;

    const createForm = useForm({
        title: '',
        destination: '',
        departure_date: '',
        return_date: '',
        requested_amount: '',
        description: '',
    });

    const receiptForm = useForm<{
        concept: string;
        amount: string;
        pdf_file: File | null;
        xml_file: File | null;
    }>({
        concept: '',
        amount: '',
        pdf_file: null,
        xml_file: null,
    });

    const handleCreateSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.post('/viaticos', createForm.data, {
            preserveScroll: true,
            onSuccess: () => {
                createForm.reset();
                setCreateOpen(false);
            },
        });
    };

    const handleReceiptSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!receiptTarget) return;

        router.post(`/viaticos/${receiptTarget.id}/comprobantes`, receiptForm.data, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                receiptForm.reset();
                setReceiptTarget(null);
            },
        });
    };

    const handleRejectSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!rejectTarget) return;

        router.post(
            `/viaticos/${rejectTarget.id}/rechazar`,
            { rejection_reason: rejectionReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectTarget(null);
                    setRejectionReason('');
                },
            }
        );
    };

    return (
        <AppLayout title="Viáticos">
            <Head title="Viáticos" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">
                            Solicitud y Comprobación de Viáticos
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Flujo jerárquico (Líder → RRHH) y carga de comprobantes fiscales PDF/XML.
                        </p>
                    </div>
                    <Button type="button" onClick={() => setCreateOpen(true)} className="shrink-0">
                        <Plus className="h-4 w-4" />
                        <span>Solicitar Viáticos</span>
                    </Button>
                </div>

                {manageQueue.length > 0 && (
                    <section className="space-y-3">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Gestión y Aprobaciones ({manageQueue.length})
                        </h3>
                        <div className="space-y-3">
                            {manageQueue.map((item) => (
                                <ExpenseCard
                                    key={item.id}
                                    item={item}
                                    showRequester
                                    onUploadReceipt={() => setReceiptTarget(item)}
                                    onReject={() => {
                                        setRejectTarget(item);
                                        setRejectionReason('');
                                    }}
                                />
                            ))}
                        </div>
                    </section>
                )}

                <section className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Mis Viáticos ({myExpenses.length})
                    </h3>
                    {myExpenses.length === 0 ? (
                        <Card>
                            <CardContent className="p-10 text-center space-y-3">
                                <div className="mx-auto h-11 w-11 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                                    <Receipt className="h-5 w-5" />
                                </div>
                                <p className="text-sm font-semibold text-foreground">
                                    No has registrado solicitudes de viáticos
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-3">
                            {myExpenses.map((item) => (
                                <ExpenseCard
                                    key={item.id}
                                    item={item}
                                    onUploadReceipt={() => setReceiptTarget(item)}
                                    onReject={() => {
                                        setRejectTarget(item);
                                        setRejectionReason('');
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* Modal Solicitar Viáticos */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Nueva Solicitud de Viáticos</DialogTitle>
                        <DialogDescription>
                            Ingresa el concepto, destino, fechas y monto estimado.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreateSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="exp-title">Concepto</Label>
                            <Input
                                id="exp-title"
                                type="text"
                                required
                                value={createForm.data.title}
                                onChange={(e) => createForm.setData('title', e.target.value)}
                            />
                            {pageErrors.title && <p className="text-xs text-destructive">{pageErrors.title}</p>}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="exp-dest">Destino</Label>
                                <Input
                                    id="exp-dest"
                                    type="text"
                                    value={createForm.data.destination}
                                    onChange={(e) => createForm.setData('destination', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="exp-amount">Monto (MXN)</Label>
                                <Input
                                    id="exp-amount"
                                    type="number"
                                    step="0.01"
                                    min="1"
                                    required
                                    value={createForm.data.requested_amount}
                                    onChange={(e) => createForm.setData('requested_amount', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="exp-dep">Salida</Label>
                                <Input
                                    id="exp-dep"
                                    type="date"
                                    required
                                    value={createForm.data.departure_date}
                                    onChange={(e) => createForm.setData('departure_date', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="exp-ret">Regreso</Label>
                                <Input
                                    id="exp-ret"
                                    type="date"
                                    required
                                    value={createForm.data.return_date}
                                    onChange={(e) => createForm.setData('return_date', e.target.value)}
                                />
                            </div>
                        </div>
                        {pageErrors.return_date && (
                            <p className="text-xs text-destructive">{pageErrors.return_date}</p>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="exp-desc">Descripción (opcional)</Label>
                            <Textarea
                                id="exp-desc"
                                rows={2}
                                value={createForm.data.description}
                                onChange={(e) => createForm.setData('description', e.target.value)}
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Enviar solicitud</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Subir Comprobante PDF/XML */}
            <Dialog open={!!receiptTarget} onOpenChange={(open) => !open && setReceiptTarget(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Subir Factura (PDF / XML)</DialogTitle>
                        <DialogDescription>
                            Adjunta los comprobantes fiscales correspondientes a {receiptTarget?.title}.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleReceiptSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="rec-concept">Concepto</Label>
                            <Input
                                id="rec-concept"
                                type="text"
                                required
                                value={receiptForm.data.concept}
                                onChange={(e) => receiptForm.setData('concept', e.target.value)}
                                placeholder="Ej. Hospedaje / Caseta / Alimentos"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="rec-amount">Importe (MXN)</Label>
                            <Input
                                id="rec-amount"
                                type="number"
                                step="0.01"
                                min="0.01"
                                required
                                value={receiptForm.data.amount}
                                onChange={(e) => receiptForm.setData('amount', e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="rec-pdf">Archivo PDF</Label>
                            <Input
                                id="rec-pdf"
                                type="file"
                                accept=".pdf,application/pdf"
                                onChange={(e) => receiptForm.setData('pdf_file', e.target.files?.[0] ?? null)}
                                className="text-xs"
                            />
                            {pageErrors.pdf_file && (
                                <p className="text-xs text-destructive">{pageErrors.pdf_file}</p>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="rec-xml">Archivo XML</Label>
                            <Input
                                id="rec-xml"
                                type="file"
                                accept=".xml,text/xml,application/xml"
                                onChange={(e) => receiptForm.setData('xml_file', e.target.files?.[0] ?? null)}
                                className="text-xs"
                            />
                            {pageErrors.xml_file && (
                                <p className="text-xs text-destructive">{pageErrors.xml_file}</p>
                            )}
                        </div>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setReceiptTarget(null)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Subir comprobante</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Rechazar */}
            <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Rechazar Viáticos</DialogTitle>
                        <DialogDescription>
                            Indica el motivo del rechazo para {rejectTarget?.title}.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleRejectSubmit} className="space-y-4">
                        <Textarea
                            rows={3}
                            required
                            minLength={5}
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Motivo del rechazo..."
                        />
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>
                                Volver
                            </Button>
                            <Button type="submit" variant="destructive">
                                Confirmar rechazo
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

function ExpenseCard({
    item,
    showRequester = false,
    onUploadReceipt,
    onReject,
}: {
    item: ExpenseItem;
    showRequester?: boolean;
    onUploadReceipt: () => void;
    onReject: () => void;
}) {
    return (
        <Card>
            <CardContent className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={STATUS_VARIANTS[item.status] ?? 'secondary'}>{item.status_label}</Badge>
                        <span className="text-xs text-muted-foreground">
                            {item.departure_date} – {item.return_date}
                            {item.destination ? ` · ${item.destination}` : ''}
                        </span>
                    </div>
                    <span className="text-sm font-bold text-foreground tabular-nums">
                        Solicitado: ${item.requested_amount.toFixed(2)} · Comprobado: $
                        {item.verified_amount.toFixed(2)}
                    </span>
                </div>

                <div>
                    <h4 className="font-bold text-foreground">
                        {item.title}
                        {showRequester && item.requester ? ` · ${item.requester.name}` : ''}
                    </h4>
                    {item.description && <p className="text-sm text-muted-foreground mt-0.5">{item.description}</p>}
                    {item.rejection_reason && (
                        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 mt-2 inline-block">
                            Motivo de rechazo: {item.rejection_reason}
                        </p>
                    )}
                </div>

                {item.receipts.length > 0 && (
                    <div className="border-t border-border pt-3 space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Comprobantes ({item.receipts.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {item.receipts.map((r) => (
                                <div
                                    key={r.id}
                                    className="inline-flex items-center gap-2 rounded-lg bg-secondary/60 border border-border px-3 py-1.5 text-xs"
                                >
                                    <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                                    <span className="font-medium text-foreground tabular-nums">
                                        {r.concept} (${r.amount.toFixed(2)})
                                    </span>
                                    {r.has_pdf && (
                                        <a
                                            href={`/viaticos/comprobantes/${r.id}/pdf`}
                                            className="text-navy-800 hover:underline font-semibold"
                                        >
                                            PDF
                                        </a>
                                    )}
                                    {r.has_xml && (
                                        <a
                                            href={`/viaticos/comprobantes/${r.id}/xml`}
                                            className="text-emerald-700 hover:underline font-semibold"
                                        >
                                            XML
                                        </a>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                    {item.can_approve && (
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => router.post(`/viaticos/${item.id}/aprobar`, {}, { preserveScroll: true })}
                        >
                            <Check className="h-3.5 w-3.5" />
                            <span>Aprobar</span>
                        </Button>
                    )}
                    {item.can_reject && (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="text-destructive border-red-200 hover:bg-red-50"
                            onClick={onReject}
                        >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Rechazar</span>
                        </Button>
                    )}
                    {item.can_upload_receipt && (
                        <Button type="button" size="sm" variant="gold" onClick={onUploadReceipt}>
                            <Upload className="h-3.5 w-3.5" />
                            <span>Subir factura PDF/XML</span>
                        </Button>
                    )}
                    {item.can_settle && (
                        <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => router.post(`/viaticos/${item.id}/cerrar`, {}, { preserveScroll: true })}
                        >
                            Cerrar comprobación
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
