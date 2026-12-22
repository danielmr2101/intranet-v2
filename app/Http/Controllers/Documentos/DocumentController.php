<?php

namespace App\Http\Controllers\Documentos;

use App\Domains\Core\Models\Team;
use App\Domains\Core\Support\PaginationPayload;
use App\Domains\Documentos\Actions\CreateDocumentAction;
use App\Domains\Documentos\Actions\CreateFolderAction;
use App\Domains\Documentos\Actions\DeleteDocumentAction;
use App\Domains\Documentos\Actions\UploadDocumentVersionAction;
use App\Domains\Documentos\Models\Document;
use App\Domains\Documentos\Models\DocumentFolder;
use App\Domains\Documentos\Models\DocumentVersion;
use App\Domains\Documentos\Requests\StoreDocumentRequest;
use App\Domains\Documentos\Requests\StoreDocumentVersionRequest;
use App\Domains\Documentos\Requests\StoreFolderRequest;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DocumentController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $folderId = $request->integer('folder') ?: null;
        $search = trim($request->string('q')->toString());

        $activeFolder = null;
        $breadcrumbs = [];

        if ($folderId !== null) {
            $activeFolder = DocumentFolder::query()->with('team:id,name,color')->findOrFail($folderId);
            Gate::authorize('view', $activeFolder);

            $cursor = $activeFolder;
            while ($cursor !== null) {
                array_unshift($breadcrumbs, [
                    'id' => $cursor->id,
                    'name' => $cursor->name,
                ]);
                $cursor = $cursor->parent_id
                    ? DocumentFolder::query()->find($cursor->parent_id)
                    : null;
            }
        }

        $folders = DocumentFolder::query()
            ->where('parent_id', $folderId)
            ->with('team:id,name,color')
            ->when(! $user->isHrOrAdmin(), function ($q) use ($user) {
                $q->where(function ($sub) use ($user) {
                    $sub->whereNull('team_id')
                        ->when($user->team_id !== null, fn ($t) => $t->orWhere('team_id', $user->team_id));
                });
            })
            ->orderBy('name')
            ->get()
            ->map(fn (DocumentFolder $f): array => [
                'id' => $f->id,
                'name' => $f->name,
                'team' => $f->team ? [
                    'id' => $f->team->id,
                    'name' => $f->team->name,
                    'color' => $f->team->color,
                ] : null,
            ]);

        $documentsQuery = Document::query()
            ->with(['team:id,name,color', 'folder:id,name', 'versions.uploader:id,name'])
            ->when(! $user->isHrOrAdmin(), function ($q) use ($user) {
                $q->where(function ($sub) use ($user) {
                    $sub->whereNull('team_id')
                        ->when($user->team_id !== null, fn ($t) => $t->orWhere('team_id', $user->team_id));
                });
            });

        if ($search !== '') {
            $documentsQuery->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        } else {
            $documentsQuery->where('folder_id', $folderId);
        }

        $documentsPaginator = $documentsQuery
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $documents = $documentsPaginator->getCollection()
            ->map(fn (Document $d): array => [
                'id' => $d->id,
                'title' => $d->title,
                'description' => $d->description,
                'current_version' => $d->current_version,
                'folder' => $d->folder ? ['id' => $d->folder->id, 'name' => $d->folder->name] : null,
                'team' => $d->team ? [
                    'id' => $d->team->id,
                    'name' => $d->team->name,
                    'color' => $d->team->color,
                ] : null,
                'versions' => $d->versions->map(fn (DocumentVersion $v): array => [
                    'id' => $v->id,
                    'version_number' => $v->version_number,
                    'original_name' => $v->original_name,
                    'mime_type' => $v->mime_type,
                    'size_bytes' => $v->size_bytes,
                    'change_notes' => $v->change_notes,
                    'uploader_name' => $v->uploader?->name,
                    'created_at' => $v->created_at?->format('d/m/Y H:i'),
                ])->values(),
                'can_delete' => $user->can('delete', $d),
            ]);

        $availableTeams = Team::query()
            ->active()
            ->when(! $user->isHrOrAdmin(), fn ($q) => $q->where('id', $user->team_id ?? 0))
            ->orderBy('name')
            ->get(['id', 'name', 'color']);

        return Inertia::render('Documentos/Index', [
            'folders' => $folders,
            'documents' => $documents,
            'pagination' => PaginationPayload::from($documentsPaginator),
            'activeFolder' => $activeFolder ? [
                'id' => $activeFolder->id,
                'name' => $activeFolder->name,
                'team_id' => $activeFolder->team_id,
            ] : null,
            'breadcrumbs' => $breadcrumbs,
            'search' => $search,
            'teams' => $availableTeams,
        ]);
    }

    public function storeFolder(StoreFolderRequest $request, CreateFolderAction $action): RedirectResponse
    {
        $action->execute($request->user(), $request->validated());

        return back()->with('success', 'Carpeta creada correctamente.');
    }

    public function storeDocument(StoreDocumentRequest $request, CreateDocumentAction $action): RedirectResponse
    {
        $action->execute($request->user(), $request->validated(), $request->file('file'));

        return back()->with('success', 'Documento subido correctamente.');
    }

    public function uploadVersion(
        StoreDocumentVersionRequest $request,
        Document $document,
        UploadDocumentVersionAction $action,
    ): RedirectResponse {
        $action->execute(
            $document,
            $request->user(),
            $request->file('file'),
            $request->string('change_notes')->toString() ?: null,
        );

        return back()->with('success', "Nueva versión v{$document->fresh()->current_version} subida.");
    }

    public function destroyDocument(Document $document, DeleteDocumentAction $action): RedirectResponse
    {
        Gate::authorize('delete', $document);
        $action->execute($document);

        return back()->with('success', 'Documento eliminado.');
    }

    public function preview(DocumentVersion $version): StreamedResponse
    {
        Gate::authorize('view', $version->document);
        abort_unless(Storage::disk('local')->exists($version->file_path), 404);

        return Storage::disk('local')->response($version->file_path, $version->original_name, [
            'Content-Type' => $version->mime_type,
        ]);
    }

    public function download(DocumentVersion $version): StreamedResponse
    {
        Gate::authorize('view', $version->document);
        abort_unless(Storage::disk('local')->exists($version->file_path), 404);

        return Storage::disk('local')->download($version->file_path, $version->original_name);
    }
}
