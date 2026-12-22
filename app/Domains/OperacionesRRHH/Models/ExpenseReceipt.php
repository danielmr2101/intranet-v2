<?php

namespace App\Domains\OperacionesRRHH\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['expense_request_id', 'concept', 'amount', 'pdf_path', 'xml_path', 'uploaded_by'])]
class ExpenseReceipt extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'expense_request_id' => 'integer',
            'uploaded_by' => 'integer',
            'amount' => 'decimal:2',
        ];
    }

    public function expenseRequest(): BelongsTo
    {
        return $this->belongsTo(ExpenseRequest::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
