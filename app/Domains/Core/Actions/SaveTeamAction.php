<?php

namespace App\Domains\Core\Actions;

use App\Domains\Core\Models\Team;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SaveTeamAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(array $data, ?Team $team = null): Team
    {
        return DB::transaction(function () use ($data, $team): Team {
            $memberIds = collect($data['member_ids'] ?? [])
                ->map(fn ($id) => (int) $id)
                ->filter()
                ->unique()
                ->values();

            $leadId = isset($data['lead_id']) && $data['lead_id'] !== null
                ? (int) $data['lead_id']
                : null;

            if ($leadId !== null && ! $memberIds->contains($leadId)) {
                $memberIds->push($leadId);
            }

            $attributes = [
                'name' => $data['name'],
                'slug' => Str::slug((string) $data['name']),
                'description' => $data['description'] ?? null,
                'lead_id' => $leadId,
                'area_id' => $data['area_id'] ?? null,
                'color' => $data['color'] ?? '#2563eb',
                'is_active' => $data['is_active'] ?? true,
            ];

            if ($team !== null) {
                $team->update($attributes);
            } else {
                $team = Team::query()->create($attributes);
            }

            // Remove members no longer assigned to this team.
            User::query()
                ->where('team_id', $team->id)
                ->whereNotIn('id', $memberIds->all())
                ->update(['team_id' => null]);

            // Assign selected members (and lead) to this team.
            if ($memberIds->isNotEmpty()) {
                User::query()
                    ->whereIn('id', $memberIds->all())
                    ->update(['team_id' => $team->id]);
            }

            return $team->fresh(['lead:id,name,email', 'area:id,name', 'members:id,name,email,role,team_id']);
        });
    }
}
