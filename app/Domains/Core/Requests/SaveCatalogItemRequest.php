<?php

namespace App\Domains\Core\Requests;

use App\Domains\Core\Support\CatalogRegistry;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class SaveCatalogItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows('manage-catalogs');
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $catalog = (string) $this->route('catalog');
        $rawId = $this->route('id');
        $ignoreId = is_numeric($rawId) ? (int) $rawId : null;

        return CatalogRegistry::rules($catalog, $ignoreId);
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'El nombre es obligatorio.',
            'name.unique' => 'Ya existe un registro con ese nombre.',
            'plate.required' => 'La placa es obligatoria.',
            'plate.unique' => 'Ya existe un vehículo con esa placa.',
            'capacity.required' => 'La capacidad es obligatoria.',
            'capacity.min' => 'La capacidad debe ser al menos 1.',
            'date.required' => 'La fecha es obligatoria.',
            'date.unique' => 'Ya existe un día festivo registrado en esa fecha.',
            'area_id.exists' => 'El área seleccionada no es válida.',
        ];
    }
}
