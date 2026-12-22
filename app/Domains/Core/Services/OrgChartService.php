<?php

namespace App\Domains\Core\Services;

use App\Models\User;
use Illuminate\Support\Collection;

class OrgChartService
{
    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function directoryUsers(): Collection
    {
        return User::query()
            ->where('is_active', true)
            ->with([
                'team:id,name,color',
                'area:id,name',
                'position:id,name',
                'manager:id,name',
            ])
            ->orderBy('name')
            ->get()
            ->map(fn (User $user): array => $this->formatUser($user));
    }

    /**
     * Build a cycle-safe hierarchical tree from users' manager_id.
     *
     * @param  Collection<int, array<string, mixed>>|null  $formattedUsers
     * @return list<array<string, mixed>>
     */
    public function buildTree(?Collection $formattedUsers = null): array
    {
        $users = $formattedUsers ?? $this->directoryUsers();
        $byId = $users->keyBy('id');
        $groupedByManager = $users->groupBy(fn (array $u) => $u['manager_id'] ?? 0);

        $roots = $users->filter(function (array $u) use ($byId): bool {
            return $u['manager_id'] === null || ! $byId->has($u['manager_id']);
        });

        $visited = [];

        return $roots
            ->map(fn (array $root): array => $this->buildNode($root, $groupedByManager, $visited))
            ->values()
            ->all();
    }

    /**
     * @param  Collection<int|string, Collection<int, array<string, mixed>>>  $grouped
     * @param  array<int, bool>  $visited
     * @return array<string, mixed>
     */
    private function buildNode(array $user, Collection $grouped, array &$visited): array
    {
        $id = (int) $user['id'];
        $visited[$id] = true;

        $children = ($grouped->get($id) ?? collect())
            ->filter(fn (array $child): bool => ! isset($visited[(int) $child['id']]))
            ->map(fn (array $child): array => $this->buildNode($child, $grouped, $visited))
            ->values()
            ->all();

        return [
            ...$user,
            'children' => $children,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role->value,
            'role_label' => $user->role->label(),
            'team_id' => $user->team_id,
            'area_id' => $user->area_id,
            'position_id' => $user->position_id,
            'manager_id' => $user->manager_id,
            'team' => $user->team ? [
                'id' => $user->team->id,
                'name' => $user->team->name,
                'color' => $user->team->color,
            ] : null,
            'area' => $user->area ? [
                'id' => $user->area->id,
                'name' => $user->area->name,
            ] : null,
            'position' => $user->position ? [
                'id' => $user->position->id,
                'name' => $user->position->name,
            ] : null,
            'manager' => $user->manager ? [
                'id' => $user->manager->id,
                'name' => $user->manager->name,
            ] : null,
        ];
    }
}
