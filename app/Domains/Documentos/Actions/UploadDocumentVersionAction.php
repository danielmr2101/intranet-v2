<?php

namespace App\Domains\Documentos\Actions;

use App\Domains\Documentos\Models\Document;
use App\Domains\Documentos\Models\DocumentVersion;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class UploadDocumentVersionAction
{
    public function execute(
        Document $document,
        User $user,
        UploadedFile $file,
        ?string $changeNotes = null,
    ): DocumentVersion {
        return DB::transaction(function () use ($document, $user, $file, $changeNotes): DocumentVersion {
            $nextVersion = ((int) $document->versions()->max('version_number')) + 1;
            $path = $file->store("documents/{$document->id}", 'local');

            $version = DocumentVersion::query()->create([
                'document_id' => $document->id,
                'version_number' => $nextVersion,
                'original_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getClientMimeType() ?: 'application/octet-stream',
                'size_bytes' => $file->getSize() ?: 0,
                'file_path' => $path,
                'change_notes' => $changeNotes ?: "Actualización v{$nextVersion}",
                'uploaded_by' => $user->id,
            ]);

            $document->update(['current_version' => $nextVersion]);

            return $version;
        });
    }
}
