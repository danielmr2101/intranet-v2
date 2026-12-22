<?php

namespace App\Domains\Recepcion\Actions;

use App\Domains\Recepcion\Models\ReceptionNote;
use App\Models\User;

class SaveNoteAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, User $actor): ReceptionNote
    {
        return ReceptionNote::query()->create([
            'title' => $data['title'],
            'content' => $data['content'],
            'is_pinned' => (bool) ($data['is_pinned'] ?? false),
            'created_by' => $actor->id,
        ]);
    }

    public function togglePin(ReceptionNote $note): ReceptionNote
    {
        $note->update(['is_pinned' => ! $note->is_pinned]);

        return $note->fresh();
    }
}
