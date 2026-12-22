<?php

namespace App\Domains\Core\Support;

use App\Domains\Core\Models\Area;
use App\Domains\Core\Models\Holiday;
use App\Domains\Core\Models\Position;
use App\Domains\Core\Models\Room;
use App\Domains\Core\Models\Vehicle;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\Rule;

class CatalogRegistry
{
    /**
     * @return array<string, array{model: class-string<Model>, label: string}>
     */
    public static function definitions(): array
    {
        return [
            'areas' => [
                'model' => Area::class,
                'label' => 'Áreas',
            ],
            'positions' => [
                'model' => Position::class,
                'label' => 'Puestos',
            ],
            'rooms' => [
                'model' => Room::class,
                'label' => 'Salas',
            ],
            'vehicles' => [
                'model' => Vehicle::class,
                'label' => 'Vehículos',
            ],
            'holidays' => [
                'model' => Holiday::class,
                'label' => 'Días Festivos',
            ],
        ];
    }

    public static function exists(string $catalog): bool
    {
        return array_key_exists($catalog, self::definitions());
    }

    /**
     * @return class-string<Model>
     */
    public static function modelClass(string $catalog): string
    {
        abort_unless(self::exists($catalog), 404);

        return self::definitions()[$catalog]['model'];
    }

    public static function label(string $catalog): string
    {
        abort_unless(self::exists($catalog), 404);

        return self::definitions()[$catalog]['label'];
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public static function rules(string $catalog, ?int $ignoreId = null): array
    {
        abort_unless(self::exists($catalog), 404);

        return match ($catalog) {
            'areas' => [
                'name' => ['required', 'string', 'max:120', Rule::unique('areas', 'name')->ignore($ignoreId)],
                'description' => ['nullable', 'string', 'max:255'],
                'is_active' => ['sometimes', 'boolean'],
            ],
            'positions' => [
                'name' => ['required', 'string', 'max:120'],
                'area_id' => ['nullable', 'integer', 'exists:areas,id'],
                'is_active' => ['sometimes', 'boolean'],
            ],
            'rooms' => [
                'name' => ['required', 'string', 'max:120', Rule::unique('rooms', 'name')->ignore($ignoreId)],
                'location' => ['nullable', 'string', 'max:120'],
                'capacity' => ['required', 'integer', 'min:1', 'max:200'],
                'is_active' => ['sometimes', 'boolean'],
            ],
            'vehicles' => [
                'name' => ['required', 'string', 'max:120'],
                'plate' => ['required', 'string', 'max:30', Rule::unique('vehicles', 'plate')->ignore($ignoreId)],
                'brand' => ['nullable', 'string', 'max:80'],
                'model' => ['nullable', 'string', 'max:80'],
                'year' => ['nullable', 'integer', 'min:1990', 'max:2100'],
                'is_active' => ['sometimes', 'boolean'],
            ],
            'holidays' => [
                'name' => ['required', 'string', 'max:120'],
                'date' => ['required', 'date', Rule::unique('holidays', 'date')->ignore($ignoreId)],
                'is_mandatory' => ['sometimes', 'boolean'],
            ],
        };
    }

    /**
     * @return array<string, Collection<int, Model>>
     */
    public static function allGrouped(): array
    {
        return [
            'areas' => Area::query()->orderBy('name')->get(),
            'positions' => Position::query()->with('area:id,name')->orderBy('name')->get(),
            'rooms' => Room::query()->orderBy('name')->get(),
            'vehicles' => Vehicle::query()->orderBy('name')->get(),
            'holidays' => Holiday::query()->orderBy('date')->get(),
        ];
    }
}
