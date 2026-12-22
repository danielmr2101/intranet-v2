<?php

namespace App\Http\Controllers\OperacionesRRHH;

use App\Domains\OperacionesRRHH\Actions\ApproveExpenseRequestAction;
use App\Domains\OperacionesRRHH\Actions\CreateExpenseRequestAction;
use App\Domains\OperacionesRRHH\Actions\RejectExpenseRequestAction;
use App\Domains\OperacionesRRHH\Actions\SettleExpenseRequestAction;
use App\Domains\OperacionesRRHH\Actions\UploadExpenseReceiptAction;
use App\Domains\OperacionesRRHH\Enums\ExpenseStatus;
use App\Domains\OperacionesRRHH\Models\ExpenseReceipt;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use App\Domains\OperacionesRRHH\Requests\RejectExpenseRequest;
use App\Domains\OperacionesRRHH\Requests\StoreExpenseReceiptRequest;
use App\Domains\OperacionesRRHH\Requests\StoreExpenseRequest;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExpenseRequestController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $myExpenses = ExpenseRequest::query()
            ->where('user_id', $user->id)
            ->with(['receipts', 'leader:id,name'])
            ->latest()
            ->get()
            ->map(fn (ExpenseRequest $e): array => $this->formatExpense($e, $user));

        $manageQueue = ExpenseRequest::query()
            ->where('user_id', '!=', $user->id)
            ->whereIn('status', [
                ExpenseStatus::PendingLeader->value,
                ExpenseStatus::PendingHr->value,
                ExpenseStatus::Approved->value,
                ExpenseStatus::InVerification->value,
            ])
            ->with(['user:id,name,team_id', 'receipts'])
            ->latest()
            ->get()
            ->filter(fn (ExpenseRequest $e): bool => $user->can('view', $e))
            ->values()
            ->map(fn (ExpenseRequest $e): array => $this->formatExpense($e, $user));

        return Inertia::render('OperacionesRRHH/Expenses/Index', [
            'myExpenses' => $myExpenses,
            'manageQueue' => $manageQueue,
        ]);
    }

    public function store(StoreExpenseRequest $request, CreateExpenseRequestAction $action): RedirectResponse
    {
        $action->execute($request->user(), $request->validated());

        return back()->with('success', 'Solicitud de viáticos enviada.');
    }

    public function approve(
        Request $request,
        ExpenseRequest $expenseRequest,
        ApproveExpenseRequestAction $action,
    ): RedirectResponse {
        if ($expenseRequest->status === ExpenseStatus::PendingLeader) {
            Gate::authorize('approveLeader', $expenseRequest);
        } else {
            Gate::authorize('approveHr', $expenseRequest);
        }

        $action->execute($expenseRequest, $request->user());

        return back()->with('success', 'Solicitud de viáticos aprobada.');
    }

    public function reject(
        RejectExpenseRequest $request,
        ExpenseRequest $expenseRequest,
        RejectExpenseRequestAction $action,
    ): RedirectResponse {
        $action->execute(
            $expenseRequest,
            $request->user(),
            $request->string('rejection_reason')->toString(),
        );

        return back()->with('success', 'Solicitud de viáticos rechazada.');
    }

    public function uploadReceipt(
        StoreExpenseReceiptRequest $request,
        ExpenseRequest $expenseRequest,
        UploadExpenseReceiptAction $action,
    ): RedirectResponse {
        $action->execute(
            expense: $expenseRequest,
            uploader: $request->user(),
            data: $request->validated(),
            pdfFile: $request->file('pdf_file'),
            xmlFile: $request->file('xml_file'),
        );

        return back()->with('success', 'Comprobante cargado correctamente.');
    }

    public function settle(ExpenseRequest $expenseRequest, SettleExpenseRequestAction $action): RedirectResponse
    {
        Gate::authorize('settle', $expenseRequest);

        $action->execute($expenseRequest);

        return back()->with('success', 'Comprobación de viáticos cerrada.');
    }

    public function downloadReceipt(ExpenseReceipt $receipt, string $type): StreamedResponse
    {
        Gate::authorize('view', $receipt->expenseRequest);

        $path = $type === 'xml' ? $receipt->xml_path : $receipt->pdf_path;
        abort_unless($path !== null && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->download($path);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatExpense(ExpenseRequest $e, $viewer): array
    {
        $verifiedTotal = $e->receipts->sum(fn (ExpenseReceipt $r) => (float) $r->amount);

        return [
            'id' => $e->id,
            'title' => $e->title,
            'destination' => $e->destination,
            'departure_date' => $e->departure_date?->format('d/m/Y'),
            'return_date' => $e->return_date?->format('d/m/Y'),
            'requested_amount' => (float) $e->requested_amount,
            'verified_amount' => $verifiedTotal,
            'description' => $e->description,
            'status' => $e->status->value,
            'status_label' => $e->status->label(),
            'rejection_reason' => $e->rejection_reason,
            'requester' => $e->relationLoaded('user') && $e->user ? [
                'id' => $e->user->id,
                'name' => $e->user->name,
            ] : null,
            'receipts' => $e->receipts->map(fn (ExpenseReceipt $r): array => [
                'id' => $r->id,
                'concept' => $r->concept,
                'amount' => (float) $r->amount,
                'has_pdf' => $r->pdf_path !== null,
                'has_xml' => $r->xml_path !== null,
            ])->values(),
            'can_approve' => $viewer->can('approveLeader', $e) || $viewer->can('approveHr', $e),
            'can_reject' => $viewer->can('reject', $e),
            'can_upload_receipt' => $viewer->can('uploadReceipt', $e),
            'can_settle' => $viewer->can('settle', $e),
        ];
    }
}
