<?php

namespace App\Domains\OperacionesRRHH\Requests;

use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use Illuminate\Foundation\Http\FormRequest;

class RejectLeaveRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var LeaveRequest|null $leaveRequest */
        $leaveRequest = $this->route('leaveRequest');

        return $leaveRequest !== null && ($this->user()?->can('reject', $leaveRequest) ?? false);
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
            'rejection_reason.min' => 'Indica el motivo con al menos 5 caracteres.',
        ];
    }
}
