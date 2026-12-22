<?php

namespace App\Domains\Documentos\Policies;

use App\Domains\Documentos\Models\DocumentFolder;
use App\Models\User;

class DocumentFolderPolicy
{
    public function view(User $user, DocumentFolder $folder): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($folder->team_id === null || $user->isHrOrAdmin()) {
            return true;
        }

        return $user->team_id !== null && $user->team_id === $folder->team_id;
    }

    public function delete(User $user, DocumentFolder $folder): bool
    {
        return $user->is_active && ($user->isHrOrAdmin() || $folder->created_by === $user->id);
    }
}
