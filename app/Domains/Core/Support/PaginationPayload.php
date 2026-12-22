<?php

namespace App\Domains\Core\Support;

use Illuminate\Pagination\LengthAwarePaginator;

class PaginationPayload
{
    /**
     * @return array{
     *     current_page: int,
     *     last_page: int,
     *     per_page: int,
     *     total: int,
     *     links: array<int, array{url: string|null, label: string, active: bool}>
     * }
     */
    public static function from(LengthAwarePaginator $paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'links' => $paginator->linkCollection()->map(fn (array $link): array => [
                'url' => $link['url'],
                'label' => $link['label'],
                'active' => (bool) $link['active'],
            ])->values()->all(),
        ];
    }
}
