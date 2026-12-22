<?php

namespace App\Domains\Documentos\Actions;

use App\Domains\Core\Actions\RecordAuditAction;
use App\Domains\Documentos\Models\Document;
use Illuminate\Support\Facades\Storage;

class DeleteDocumentAction
{
    public function execute(Document $document): void
    {
        app(RecordAuditAction::class)->execute(
            actor: auth()->user(),
            action: 'document.deleted',
            description: "Documento eliminado: {$document->title}",
            auditable: $document,
        );

        foreach ($document->versions as $version) {
            if (Storage::disk('local')->exists($version->file_path)) {
                Storage::disk('local')->delete($version->file_path);
            }
        }

        $document->delete();
    }
}
