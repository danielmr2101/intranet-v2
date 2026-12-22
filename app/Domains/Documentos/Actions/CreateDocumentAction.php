<?php

namespace App\Domains\Documentos\Actions;

use App\Domains\Documentos\Models\Document;
use App\Domains\Documentos\Models\DocumentFolder;
use App\Domains\Documentos\Models\DocumentVersion;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class CreateDocumentAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(User $user, array $data, UploadedFile $file): Document
    {
        $teamId = isset($data['team_id']) && $data['team_id'] !== null
            ? (int) $data['team_id']
            : null;

        if (! empty($data['folder_id'])) {
            $folder = DocumentFolder::query()->findOrFail((int) $data['folder_id']);
            Gate::authorize('view', $folder);
            $teamId ??= $folder->team_id;
        }

        if ($teamId !== null && ! $user->isHrOrAdmin() && $user->team_id !== $teamId) {
            abort(403, 'No tienes permiso para subir documentos a ese equipo.');
        }

        return DB::transaction(function () use ($user, $data, $file, $teamId): Document {
            $document = Document::query()->create([
                'folder_id' => $data['folder_id'] ?? null,
                'team_id' => $teamId,
                'title' => $data['title'],
                'description' => $data['description'] ?? null,
                'current_version' => 1,
                'created_by' => $user->id,
            ]);

            $path = $file->store("documents/{$document->id}", 'local');

            DocumentVersion::query()->create([
                'document_id' => $document->id,
                'version_number' => 1,
                'original_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getClientMimeType() ?: 'application/octet-stream',
                'size_bytes' => $file->getSize() ?: 0,
                'file_path' => $path,
                'change_notes' => 'Versión inicial',
                'uploaded_by' => $user->id,
            ]);

            return $document->fresh(['versions', 'team', 'folder']);
        });
    }
}
