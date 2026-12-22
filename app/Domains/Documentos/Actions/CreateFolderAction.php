<?php

namespace App\Domains\Documentos\Actions;

use App\Domains\Documentos\Models\DocumentFolder;
use App\Models\User;
use Illuminate\Support\Facades\Gate;

class CreateFolderAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(User $user, array $data): DocumentFolder
    {
        $teamId = isset($data['team_id']) && $data['team_id'] !== null
            ? (int) $data['team_id']
            : null;

        if (! empty($data['parent_id'])) {
            $parent = DocumentFolder::query()->findOrFail((int) $data['parent_id']);
            Gate::authorize('view', $parent);
            $teamId ??= $parent->team_id;
        }

        if ($teamId !== null && ! $user->isHrOrAdmin() && $user->team_id !== $teamId) {
            abort(403, 'No tienes permiso para crear carpetas en ese equipo.');
        }

        return DocumentFolder::query()->create([
            'name' => $data['name'],
            'parent_id' => $data['parent_id'] ?? null,
            'team_id' => $teamId,
            'created_by' => $user->id,
        ]);
    }
}
