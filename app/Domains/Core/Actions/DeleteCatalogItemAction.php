<?php

namespace App\Domains\Core\Actions;

use App\Domains\Core\Support\CatalogRegistry;

class DeleteCatalogItemAction
{
    public function execute(string $catalog, int $id): void
    {
        $modelClass = CatalogRegistry::modelClass($catalog);
        $record = $modelClass::query()->findOrFail($id);
        $record->delete();
    }
}
