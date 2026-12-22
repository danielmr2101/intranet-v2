<?php

namespace App\Domains\Core\Actions;

use App\Models\User;
use Illuminate\Validation\ValidationException;

class UpdateUserOrgAction
{
    /**
     * @param  array<string, mixed>  $data
     *
     * @throws ValidationException
     */
    public function execute(User $target, array $data): User
    {
        $managerId = isset($data['manager_id']) && $data['manager_id'] !== null
            ? (int) $data['manager_id']
            : null;

        if ($managerId !== null && $this->createsCycle($target, $managerId)) {
            throw ValidationException::withMessages([
                'manager_id' => 'La asignación genera una jerarquía circular.',
            ]);
        }

        $target->update([
            'area_id' => $data['area_id'] ?? null,
            'position_id' => $data['position_id'] ?? null,
            'team_id' => $data['team_id'] ?? null,
            'manager_id' => $managerId,
        ]);

        return $target->fresh(['team', 'area', 'position', 'manager']);
    }

    private function createsCycle(User $target, int $proposedManagerId): bool
    {
        if ($proposedManagerId === $target->id) {
            return true;
        }

        $visited = [$target->id => true];
        $currentId = $proposedManagerId;

        while ($currentId !== null) {
            if (isset($visited[$currentId])) {
                return true;
            }

            $visited[$currentId] = true;
            $currentId = User::query()->whereKey($currentId)->value('manager_id');
            $currentId = $currentId !== null ? (int) $currentId : null;
        }

        return false;
    }
}
