<?php

namespace App\Domains\Documentos\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->is_active ?? false;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:1000'],
            'folder_id' => ['nullable', 'integer', 'exists:document_folders,id'],
            'team_id' => ['nullable', 'integer', 'exists:teams,id'],
            'file' => ['required', 'file', 'mimes:pdf,doc,docx,xls,xlsx,csv,txt,png,jpg,jpeg,webp,xml', 'max:20480'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'El título del documento es obligatorio.',
            'file.required' => 'Selecciona un archivo para subir.',
            'file.mimes' => 'Formato no permitido. Usa PDF, Office, CSV, TXT, XML o imagen.',
        ];
    }
}
