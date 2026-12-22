<?php

namespace App\Domains\OperacionesRRHH\Requests;

use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use Illuminate\Foundation\Http\FormRequest;

class RejectExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var ExpenseRequest|null $expense */
        $expense = $this->route('expenseRequest');

        return $expense !== null && ($this->user()?->can('reject', $expense) ?? false);
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'rejection_reason' => ['required', 'string', 'min:5', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'rejection_reason.required' => 'El motivo de rechazo es obligatorio.',
            'rejection_reason.min' => 'Describe el motivo con al menos 5 caracteres.',
        ];
    }
}
