import ConfirmModal from '@/Components/ConfirmModal';
import Pagination from '@/Components/Pagination';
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
import { cn } from '@/lib/utils';
import { PaginationMeta, SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    ChevronRight,
    Download,
    Eye,
    FileText,
    Folder,
    FolderPlus,
    Search,
    Trash2,
    Upload,
} from 'lucide-react';
import { FormEvent, useState } from 'react';

interface TeamBadge {
    id: number;
    name: string;
    color: string;
}

interface FolderItem {
    id: number;
    name: string;
    team: TeamBadge | null;
}

interface VersionItem {
    id: number;
    version_number: number;
    original_name: string;
    mime_type: string;
    size_bytes: number;
    change_notes: string | null;
    uploader_name: string | null;
    created_at: string | null;
}

interface DocumentItem {
    id: number;
    title: string;
    description: string | null;
    current_version: number;
    folder: { id: number; name: string } | null;
    team: TeamBadge | null;
    versions: VersionItem[];
    can_delete: boolean;
}

interface Props {
    folders: FolderItem[];
    documents: DocumentItem[];
    pagination?: PaginationMeta;
    activeFolder: { id: number; name: string; team_id: number | null } | null;
    breadcrumbs: { id: number; name: string }[];
    search: string;
    teams: TeamBadge[];
}

const selectClassName =
    'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentsIndex({
    folders,
    documents,
    pagination,
    activeFolder,
    breadcrumbs,
    search,
    teams,
}: Props) {
    const [searchQuery, setSearchQuery] = useState(search);
    const [folderModalOpen, setFolderModalOpen] = useState(false);
    const [docModalOpen, setDocModalOpen] = useState(false);
    const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
    const [selectedVersion, setSelectedVersion] = useState<VersionItem | null>(null);
    const [pendingDeleteDoc, setPendingDeleteDoc] = useState<DocumentItem | null>(null);

    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;

    const folderForm = useForm({
        name: '',
        team_id: activeFolder?.team_id ? String(activeFolder.team_id) : '',
    });

    const docForm = useForm<{
        title: string;
        description: string;
        team_id: string;
        file: File | null;
    }>({
        title: '',
        description: '',
        team_id: activeFolder?.team_id ? String(activeFolder.team_id) : '',
        file: null,
    });

    const versionForm = useForm<{
        file: File | null;
        change_notes: string;
    }>({
        file: null,
        change_notes: '',
    });

    const navigateFolder = (folderId: number | null) => {
        router.get('/documentos', folderId ? { folder: folderId } : {}, { preserveState: false });
    };

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get('/documentos', searchQuery.trim() ? { q: searchQuery.trim() } : {}, {
            preserveState: true,
        });
    };

    const handleCreateFolder = (e: FormEvent) => {
        e.preventDefault();
        router.post(
            '/documentos/carpetas',
            {
                name: folderForm.data.name,
                parent_id: activeFolder?.id ?? null,
                team_id: folderForm.data.team_id ? Number(folderForm.data.team_id) : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    folderForm.reset('name');
                    setFolderModalOpen(false);
                },
            }
        );
    };

    const handleCreateDocument = (e: FormEvent) => {
        e.preventDefault();
        router.post(
            '/documentos',
            {
                title: docForm.data.title,
                description: docForm.data.description || null,
                folder_id: activeFolder?.id ?? null,
                team_id: docForm.data.team_id ? Number(docForm.data.team_id) : null,
                file: docForm.data.file,
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    docForm.reset();
                    setDocModalOpen(false);
                },
            }
        );
    };

    const handleUploadVersion = (e: FormEvent) => {
        e.preventDefault();
        if (!previewDoc || !versionForm.data.file) return;

        router.post(
            `/documentos/${previewDoc.id}/versiones`,
            {
                file: versionForm.data.file,
                change_notes: versionForm.data.change_notes || null,
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    versionForm.reset();
                    setPreviewDoc(null);
                    setSelectedVersion(null);
                },
            }
        );
    };

    const openPreview = (doc: DocumentItem) => {
        setPreviewDoc(doc);
        setSelectedVersion(doc.versions[0] ?? null);
    };

    const isPreviewable = (mime: string): 'pdf' | 'image' | 'none' => {
        if (mime === 'application/pdf') return 'pdf';
        if (mime.startsWith('image/')) return 'image';
        return 'none';
    };

    return (
        <AppLayout title="Documentos">
            <Head title="Documentos" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Repositorio Documental</h2>
                        <p className="text-sm text-muted-foreground">
                            Carpetas por equipo, búsqueda, vista previa en línea y control de versiones.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" onClick={() => setFolderModalOpen(true)}>
                            <FolderPlus className="h-4 w-4" />
                            <span>Nueva Carpeta</span>
                        </Button>
                        <Button type="button" onClick={() => setDocModalOpen(true)}>
                            <Upload className="h-4 w-4" />
                            <span>Subir Documento</span>
                        </Button>
                    </div>
                </div>

                {/* Search + Breadcrumbs */}
                <Card>
                    <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <nav className="flex flex-wrap items-center gap-1.5 text-sm">
                            <button
                                type="button"
                                onClick={() => navigateFolder(null)}
                                className="font-semibold text-navy-800 hover:underline cursor-pointer"
                            >
                                Raíz
                            </button>
                            {breadcrumbs.map((b) => (
                                <span key={b.id} className="flex items-center gap-1.5">
                                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                                    <button
                                        type="button"
                                        onClick={() => navigateFolder(b.id)}
                                        className="font-medium text-foreground hover:text-navy-800 cursor-pointer"
                                    >
                                        {b.name}
                                    </button>
                                </span>
                            ))}
                        </nav>

                        <form onSubmit={handleSearch} className="flex gap-2">
                            <div className="relative">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                <Input
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Buscar documentos..."
                                    className="pl-8 h-9"
                                />
                            </div>
                            <Button type="submit" size="sm" variant="secondary" className="h-9">
                                Buscar
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Folders */}
                {!search && folders.length > 0 && (
                    <section className="space-y-2.5">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Carpetas ({folders.length})
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            {folders.map((folder) => (
                                <button
                                    key={folder.id}
                                    type="button"
                                    onClick={() => navigateFolder(folder.id)}
                                    className="bg-card rounded-xl border border-border p-4 text-left hover:border-navy-700/40 hover:shadow-xs transition-all flex items-center justify-between gap-2 cursor-pointer"
                                >
                                    <span className="flex items-center gap-2 font-semibold text-foreground truncate text-sm">
                                        <Folder className="h-4 w-4 text-gold-600 shrink-0" />
                                        <span className="truncate">{folder.name}</span>
                                    </span>
                                    <span
                                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold text-white shrink-0"
                                        style={{ backgroundColor: folder.team?.color ?? '#64748b' }}
                                    >
                                        {folder.team?.name ?? 'General'}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </section>
                )}

                {/* Documents */}
                <section className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Documentos ({documents.length})
                    </h3>
                    {documents.length === 0 ? (
                        <Card>
                            <CardContent className="p-10 text-center space-y-3">
                                <div className="mx-auto h-11 w-11 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                                    <FileText className="h-5 w-5" />
                                </div>
                                <p className="text-sm font-semibold text-foreground">
                                    No hay documentos en esta ubicación
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card className="divide-y divide-border overflow-hidden">
                            {documents.map((doc) => {
                                const latest = doc.versions[0];
                                return (
                                    <div
                                        key={doc.id}
                                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                                    >
                                        <div className="space-y-1 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <FileText className="h-4 w-4 text-navy-800 shrink-0" />
                                                <h4 className="font-bold text-foreground truncate">{doc.title}</h4>
                                                <Badge variant="info" className="tabular-nums">
                                                    v{doc.current_version}
                                                </Badge>
                                                <span
                                                    className="px-2 py-0.5 rounded-full text-[11px] font-semibold text-white"
                                                    style={{ backgroundColor: doc.team?.color ?? '#64748b' }}
                                                >
                                                    {doc.team?.name ?? 'General'}
                                                </span>
                                            </div>
                                            {doc.description && (
                                                <p className="text-xs text-muted-foreground">{doc.description}</p>
                                            )}
                                            {latest && (
                                                <p className="text-xs text-muted-foreground">
                                                    {latest.original_name} · {formatBytes(latest.size_bytes)} · Subido
                                                    por {latest.uploader_name ?? 'Usuario'}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openPreview(doc)}
                                            >
                                                <Eye className="h-3.5 w-3.5" />
                                                <span>Vista previa / Versiones</span>
                                            </Button>
                                            {latest && (
                                                <Button asChild size="sm" variant="secondary">
                                                    <a href={`/documentos/versiones/${latest.id}/descargar`}>
                                                        <Download className="h-3.5 w-3.5" />
                                                        <span>Descargar</span>
                                                    </a>
                                                </Button>
                                            )}
                                            {doc.can_delete && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="ghost"
                                                    className="text-destructive hover:bg-red-50"
                                                    onClick={() => setPendingDeleteDoc(doc)}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    <span>Eliminar</span>
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </Card>
                    )}
                </section>

                <Pagination meta={pagination} />
            </div>

            {/* Modal Nueva Carpeta */}
            <Dialog open={folderModalOpen} onOpenChange={setFolderModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Nueva Carpeta</DialogTitle>
                        <DialogDescription>Organiza tus documentos por área o equipo.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateFolder} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="folder-name">Nombre</Label>
                            <Input
                                id="folder-name"
                                type="text"
                                required
                                value={folderForm.data.name}
                                onChange={(e) => folderForm.setData('name', e.target.value)}
                            />
                        </div>
                        {!activeFolder && (
                            <div className="space-y-1.5">
                                <Label htmlFor="folder-team">Permiso de acceso</Label>
                                <select
                                    id="folder-team"
                                    value={folderForm.data.team_id}
                                    onChange={(e) => folderForm.setData('team_id', e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">General (toda la firma)</option>
                                    {teams.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            Solo {t.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setFolderModalOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Crear</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Subir Documento */}
            <Dialog open={docModalOpen} onOpenChange={setDocModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Subir Documento</DialogTitle>
                        <DialogDescription>Carga un nuevo archivo al repositorio.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateDocument} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="doc-title">Título</Label>
                            <Input
                                id="doc-title"
                                type="text"
                                required
                                value={docForm.data.title}
                                onChange={(e) => docForm.setData('title', e.target.value)}
                            />
                            {pageErrors.title && <p className="text-xs text-destructive">{pageErrors.title}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="doc-desc">Descripción (opcional)</Label>
                            <Textarea
                                id="doc-desc"
                                rows={2}
                                value={docForm.data.description}
                                onChange={(e) => docForm.setData('description', e.target.value)}
                            />
                        </div>
                        {!activeFolder && (
                            <div className="space-y-1.5">
                                <Label htmlFor="doc-team">Visibilidad</Label>
                                <select
                                    id="doc-team"
                                    value={docForm.data.team_id}
                                    onChange={(e) => docForm.setData('team_id', e.target.value)}
                                    className={selectClassName}
                                >
                                    <option value="">General (toda la firma)</option>
                                    {teams.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            Solo {t.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                        <div className="space-y-1.5">
                            <Label htmlFor="doc-file">Archivo</Label>
                            <Input
                                id="doc-file"
                                type="file"
                                required
                                onChange={(e) => docForm.setData('file', e.target.files?.[0] ?? null)}
                                className="text-xs"
                            />
                            {pageErrors.file && <p className="text-xs text-destructive">{pageErrors.file}</p>}
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDocModalOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit">Subir</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Vista Previa + Versiones */}
            <Dialog
                open={!!previewDoc && !!selectedVersion}
                onOpenChange={(open) => {
                    if (!open) {
                        setPreviewDoc(null);
                        setSelectedVersion(null);
                    }
                }}
            >
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    {previewDoc && selectedVersion && (
                        <>
                            <DialogHeader>
                                <DialogTitle>{previewDoc.title}</DialogTitle>
                                <DialogDescription>
                                    Versión v{selectedVersion.version_number} · {selectedVersion.original_name}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                                <div className="lg:col-span-2 rounded-xl border border-border bg-secondary/40 min-h-80 flex items-center justify-center overflow-hidden">
                                    {isPreviewable(selectedVersion.mime_type) === 'pdf' && (
                                        <iframe
                                            src={`/documentos/versiones/${selectedVersion.id}/vista-previa`}
                                            title={selectedVersion.original_name}
                                            className="w-full h-96"
                                        />
                                    )}
                                    {isPreviewable(selectedVersion.mime_type) === 'image' && (
                                        <img
                                            src={`/documentos/versiones/${selectedVersion.id}/vista-previa`}
                                            alt={selectedVersion.original_name}
                                            className="max-h-96 object-contain"
                                        />
                                    )}
                                    {isPreviewable(selectedVersion.mime_type) === 'none' && (
                                        <div className="p-6 text-center space-y-3">
                                            <p className="text-sm text-muted-foreground">
                                                Vista previa directa disponible para PDF e imágenes.
                                            </p>
                                            <Button asChild size="sm">
                                                <a href={`/documentos/versiones/${selectedVersion.id}/descargar`}>
                                                    <Download className="h-3.5 w-3.5" />
                                                    <span>Descargar {selectedVersion.original_name}</span>
                                                </a>
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                                            Historial de Versiones
                                        </h4>
                                        <div className="space-y-1.5 max-h-48 overflow-y-auto">
                                            {previewDoc.versions.map((v) => (
                                                <button
                                                    key={v.id}
                                                    type="button"
                                                    onClick={() => setSelectedVersion(v)}
                                                    className={cn(
                                                        'w-full text-left rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors',
                                                        selectedVersion.id === v.id
                                                            ? 'border-navy-800 bg-navy-50'
                                                            : 'border-border hover:bg-secondary/50'
                                                    )}
                                                >
                                                    <p className="font-bold text-foreground">
                                                        v{v.version_number} · {v.created_at}
                                                    </p>
                                                    <p className="text-muted-foreground truncate">
                                                        {v.change_notes ?? v.original_name}
                                                    </p>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <form
                                        onSubmit={handleUploadVersion}
                                        className="border-t border-border pt-4 space-y-2.5"
                                    >
                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Subir Nueva Versión
                                        </h4>
                                        <Input
                                            type="file"
                                            required
                                            onChange={(e) => versionForm.setData('file', e.target.files?.[0] ?? null)}
                                            className="text-xs"
                                        />
                                        <Input
                                            type="text"
                                            value={versionForm.data.change_notes}
                                            onChange={(e) => versionForm.setData('change_notes', e.target.value)}
                                            placeholder="Nota de cambios (opcional)"
                                            className="h-8 text-xs"
                                        />
                                        <Button type="submit" size="sm" className="w-full">
                                            Subir v{previewDoc.current_version + 1}
                                        </Button>
                                    </form>
                                </div>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            <ConfirmModal
                open={pendingDeleteDoc !== null}
                title="Eliminar documento"
                message={
                    pendingDeleteDoc ? `¿Eliminar "${pendingDeleteDoc.title}" y todas sus versiones?` : ''
                }
                confirmLabel="Eliminar"
                onConfirm={() => {
                    if (!pendingDeleteDoc) return;
                    router.delete(`/documentos/${pendingDeleteDoc.id}`, {
                        preserveScroll: true,
                        onFinish: () => setPendingDeleteDoc(null),
                    });
                }}
                onCancel={() => setPendingDeleteDoc(null)}
            />
        </AppLayout>
    );
}
