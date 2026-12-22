<?php

namespace App\Domains\Core\Actions;

use App\Domains\Core\Models\Team;

class DeleteTeamAction
{
    public function execute(Team $team): void
    {
        $team->delete();
    }
}
