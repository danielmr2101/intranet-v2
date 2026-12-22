<?php

namespace App\Domains\Documentos\Requests;

use App\Domains\Documentos\Models\Document;
use Illuminate\Foundation\Http\FormRequest;

class StoreDocumentVersionRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Document|null $document */
        $document = $this->route('document');

        return $document !== null && ($this->user()?->can('uploadVersion', $document) ?? false);
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'mimes:pdf,doc,docx,xls,xlsx,csv,txt,png,jpg,jpeg,webp,xml', 'max:20480'],
            'change_notes' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'file.required' => 'Selecciona el archivo de la nueva versión.',
            'file.mimes' => 'Formato no permitido.',
        ];
    }
}
