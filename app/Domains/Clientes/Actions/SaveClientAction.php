<?php

namespace App\Domains\Clientes\Actions;

use App\Domains\Clientes\Models\Client;
use App\Models\User;

class SaveClientAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, User $actor): Client
    {
        return Client::query()->create([
            'name' => $data['name'],
            'type' => $data['type'],
            'tier' => $data['tier'],
            'company_name' => $data['company_name'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'team_id' => $data['team_id'] ?? $actor->team_id,
            'responsible_id' => $data['responsible_id'] ?? $actor->id,
            'special_date' => $data['special_date'] ?? null,
            'special_date_label' => $data['special_date_label'] ?? (! empty($data['special_date']) ? 'Cumpleaños' : null),
            'preferences' => $data['preferences'] ?? null,
            'notes' => $data['notes'] ?? null,
            'is_active' => $data['is_active'] ?? true,
            'created_by' => $actor->id,
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Client $client, array $data): Client
    {
        $client->update([
            'name' => $data['name'],
            'type' => $data['type'],
            'tier' => $data['tier'],
            'company_name' => $data['company_name'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'team_id' => $data['team_id'] ?? null,
            'responsible_id' => $data['responsible_id'] ?? null,
            'special_date' => $data['special_date'] ?? null,
            'special_date_label' => $data['special_date_label'] ?? (! empty($data['special_date']) ? 'Cumpleaños' : null),
            'preferences' => $data['preferences'] ?? null,
            'notes' => $data['notes'] ?? null,
            'is_active' => $data['is_active'] ?? $client->is_active,
        ]);

        return $client->fresh(['team', 'responsible']);
    }

    public function markCongratulated(Client $client, int $year): Client
    {
        $client->update(['last_congratulated_year' => $year]);

        return $client->fresh();
    }
}
