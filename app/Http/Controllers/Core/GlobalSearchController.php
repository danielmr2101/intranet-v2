<?php

namespace App\Http\Controllers\Core;

use App\Domains\Clientes\Models\Client;
use App\Domains\Documentos\Models\Document;
use App\Domains\Proyectos\Models\TeamProject;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GlobalSearchController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();
        $term = trim($request->string('q')->toString());

        if (mb_strlen($term) < 2) {
            return response()->json(['results' => []]);
        }

        $like = '%'.mb_strtolower($term).'%';
        $results = [];

        // 1. Clientes
        $clients = Client::query()
            ->visibleTo($user)
            ->where('is_active', true)
            ->where(function ($q) use ($like) {
                $q->whereRaw('LOWER(name) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(COALESCE(company_name, \'\')) LIKE ?', [$like]);
            })
            ->limit(5)
            ->get(['id', 'name', 'company_name', 'tier']);

        foreach ($clients as $c) {
            $results[] = [
                'type' => 'client',
                'type_label' => $c->tier->value === 'vip' ? 'Cliente VIP' : 'Cliente',
                'title' => $c->name,
                'subtitle' => $c->company_name ?? $c->tier->label(),
                'href' => '/clientes',
            ];
        }

        // 2. Colaboradores
        $users = User::query()
            ->where('is_active', true)
            ->where(function ($q) use ($like) {
                $q->whereRaw('LOWER(name) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(email) LIKE ?', [$like]);
            })
            ->limit(5)
            ->get(['id', 'name', 'email']);

        foreach ($users as $u) {
            $results[] = [
                'type' => 'user',
                'type_label' => 'Colaborador',
                'title' => $u->name,
                'subtitle' => $u->email,
                'href' => '/directorio',
            ];
        }

        // 3. Proyectos (Mi Equipo)
        $projectsQuery = TeamProject::query()
            ->whereRaw('LOWER(name) LIKE ?', [$like]);

        if (! $user->isHrOrAdmin()) {
            $ledIds = $user->ledTeams()->pluck('id')->all();
            if ($user->team_id !== null) {
                $ledIds[] = $user->team_id;
            }
            $projectsQuery->whereIn('team_id', array_values(array_unique($ledIds)));
        }

        foreach ($projectsQuery->limit(5)->get(['id', 'name', 'team_id']) as $p) {
            $results[] = [
                'type' => 'project',
                'type_label' => 'Proyecto',
                'title' => $p->name,
                'subtitle' => 'Mi Equipo · Gantt',
                'href' => $user->isHrOrAdmin() && $p->team_id ? "/mi-equipo?team={$p->team_id}" : '/mi-equipo',
            ];
        }

        // 4. Documentos
        $docsQuery = Document::query()
            ->whereRaw('LOWER(title) LIKE ?', [$like]);

        if (! $user->isHrOrAdmin()) {
            $docsQuery->where(function ($q) use ($user) {
                $q->whereNull('team_id');
                if ($user->team_id !== null) {
                    $q->orWhere('team_id', $user->team_id);
                }
            });
        }

        foreach ($docsQuery->limit(5)->get(['id', 'title']) as $d) {
            $results[] = [
                'type' => 'document',
                'type_label' => 'Documento',
                'title' => $d->title,
                'subtitle' => 'Repositorio documental',
                'href' => '/documentos?q='.urlencode($d->title),
            ];
        }

        return response()->json(['results' => $results]);
    }
}
