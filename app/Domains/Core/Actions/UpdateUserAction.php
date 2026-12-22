<?php

namespace App\Domains\Core\Actions;

use App\Domains\Core\Enums\UserRole;
use App\Models\User;

class UpdateUserAction
{
    public function __construct(
        private readonly RecordAuditAction $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(User $actor, User $target, array $data): User
    {
        $oldRole = $target->role->value;
        $attributes = [
            'name' => $data['name'],
            'email' => mb_strtolower(trim((string) $data['email'])),
            'team_id' => $data['team_id'] ?? $target->team_id,
            'vacation_days_balance' => $data['vacation_days_balance'] ?? $target->vacation_days_balance,
        ];

        if (isset($data['role']) && $actor->can('updateRole', $target)) {
            $attributes['role'] = UserRole::from((string) $data['role']);
        }

        if (isset($data['is_active']) && ! $actor->is($target)) {
            $attributes['is_active'] = (bool) $data['is_active'];
        }

        $target->update($attributes);

        $this->audit->execute(
            actor: $actor,
            action: 'user.updated',
            description: "Usuario actualizado: {$target->name}",
            auditable: $target,
            metadata: [
                'old_role' => $oldRole,
                'new_role' => $target->fresh()->role->value,
                'is_active' => $target->fresh()->is_active,
            ],
        );

        return $target->fresh(['team']);
    }
}
