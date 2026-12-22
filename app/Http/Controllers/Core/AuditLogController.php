<?php

namespace App\Http\Controllers\Core;

use App\Domains\Core\Models\AuditLog;
use App\Domains\Core\Support\PaginationPayload;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    public function index(): Response
    {
        Gate::authorize('access-admin');

        $paginator = AuditLog::query()
            ->with('actor:id,name,email')
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        $logs = $paginator->getCollection()->map(fn (AuditLog $log): array => [
            'id' => $log->id,
            'action' => $log->action,
            'description' => $log->description,
            'ip_address' => $log->ip_address,
            'metadata' => $log->metadata,
            'actor' => $log->actor ? ['id' => $log->actor->id, 'name' => $log->actor->name] : null,
            'created_at' => $log->created_at?->format('d/m/Y H:i:s'),
        ]);

        return Inertia::render('Core/Audit/Index', [
            'logs' => $logs,
            'pagination' => PaginationPayload::from($paginator),
        ]);
    }
}
