<?php

namespace App\Domains\Core\Actions;

use App\Domains\Core\Support\CatalogRegistry;
use Illuminate\Database\Eloquent\Model;

class SaveCatalogItemAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(string $catalog, array $data, ?int $id = null): Model
    {
        $modelClass = CatalogRegistry::modelClass($catalog);

        if ($id !== null) {
            /** @var Model $record */
            $record = $modelClass::query()->findOrFail($id);
            $record->update($data);

            return $record->fresh();
        }

        return $modelClass::query()->create($data);
    }
}
