<?php

namespace App\Domains\Documentos\Policies;

use App\Domains\Documentos\Models\Document;
use App\Models\User;

class DocumentPolicy
{
    public function view(User $user, Document $document): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($document->team_id === null || $user->isHrOrAdmin()) {
            return true;
        }

        return $user->team_id !== null && $user->team_id === $document->team_id;
    }

    public function uploadVersion(User $user, Document $document): bool
    {
        return $this->view($user, $document);
    }

    public function delete(User $user, Document $document): bool
    {
        return $user->is_active && ($user->isHrOrAdmin() || $document->created_by === $user->id);
    }
}
