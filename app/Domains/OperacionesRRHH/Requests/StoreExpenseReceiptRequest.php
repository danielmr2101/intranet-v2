<?php

namespace App\Domains\OperacionesRRHH\Requests;

use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use Illuminate\Foundation\Http\FormRequest;

class StoreExpenseReceiptRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var ExpenseRequest|null $expense */
        $expense = $this->route('expenseRequest');

        return $expense !== null && ($this->user()?->can('uploadReceipt', $expense) ?? false);
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'concept' => ['required', 'string', 'max:160'],
            'amount' => ['required', 'numeric', 'min:0.01', 'max:999999.99'],
            'pdf_file' => ['nullable', 'file', 'mimes:pdf', 'max:10240', 'required_without:xml_file'],
            'xml_file' => ['nullable', 'file', 'extensions:xml', 'max:5120', 'required_without:pdf_file'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'concept.required' => 'El concepto de la factura es obligatorio.',
            'amount.required' => 'El importe del comprobante es obligatorio.',
            'pdf_file.mimes' => 'El archivo debe ser un PDF válido.',
            'pdf_file.required_without' => 'Debes adjuntar al menos una factura en PDF o XML.',
            'xml_file.extensions' => 'El archivo debe tener extensión .xml.',
            'xml_file.required_without' => 'Debes adjuntar al menos una factura en PDF o XML.',
        ];
    }
}
