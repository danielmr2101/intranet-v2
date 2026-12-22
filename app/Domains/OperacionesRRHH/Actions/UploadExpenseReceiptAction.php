<?php

namespace App\Domains\OperacionesRRHH\Actions;

use App\Domains\OperacionesRRHH\Enums\ExpenseStatus;
use App\Domains\OperacionesRRHH\Models\ExpenseReceipt;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use App\Models\User;
use Illuminate\Http\UploadedFile;

class UploadExpenseReceiptAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(
        ExpenseRequest $expense,
        User $uploader,
        array $data,
        ?UploadedFile $pdfFile = null,
        ?UploadedFile $xmlFile = null,
    ): ExpenseReceipt {
        $directory = "expenses/{$expense->id}";

        $pdfPath = $pdfFile?->store($directory, 'local');
        $xmlPath = $xmlFile?->store($directory, 'local');

        $receipt = ExpenseReceipt::query()->create([
            'expense_request_id' => $expense->id,
            'concept' => $data['concept'],
            'amount' => $data['amount'],
            'pdf_path' => $pdfPath,
            'xml_path' => $xmlPath,
            'uploaded_by' => $uploader->id,
        ]);

        if ($expense->status === ExpenseStatus::Approved) {
            $expense->update(['status' => ExpenseStatus::InVerification]);
        }

        return $receipt;
    }
}
