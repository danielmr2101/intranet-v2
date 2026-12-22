<?php

namespace App\Domains\Core\Actions;

use App\Domains\Core\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class CreateUserAction
{
    public function __construct(
        private readonly RecordAuditAction $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(User $actor, array $data): User
    {
        $requestedRole = UserRole::from((string) $data['role']);
        $role = $actor->isSuperAdmin() ? $requestedRole : UserRole::Collaborator;

        $user = User::query()->create([
            'name' => $data['name'],
            'email' => mb_strtolower(trim((string) $data['email'])),
            'password' => Hash::make((string) $data['password']),
            'role' => $role,
            'team_id' => $data['team_id'] ?? null,
            'vacation_days_balance' => $data['vacation_days_balance'] ?? 12,
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        $this->audit->execute(
            actor: $actor,
            action: 'user.created',
            description: "Usuario creado: {$user->name} ({$user->email})",
            auditable: $user,
            metadata: ['role' => $user->role->value],
        );

        return $user;
    }
}
