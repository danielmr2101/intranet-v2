<?php

namespace App\Domains\Core\Actions;

use App\Domains\Core\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class RecordAuditAction
{
    /**
     * @param  array<string, mixed>|null  $metadata
     */
    public function execute(
        ?User $actor,
        string $action,
        string $description,
        ?Model $auditable = null,
        ?array $metadata = null,
    ): AuditLog {
        return AuditLog::query()->create([
            'user_id' => $actor?->id,
            'action' => $action,
            'auditable_type' => $auditable?->getMorphClass(),
            'auditable_id' => $auditable?->getKey(),
            'description' => $description,
            'metadata' => $metadata,
            'ip_address' => request()?->ip(),
            'created_at' => now(),
        ]);
    }
}
