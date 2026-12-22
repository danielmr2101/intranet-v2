<?php

namespace App\Domains\Reportes\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'name',
    'original_filename',
    'file_path',
    'status',
    'total_rows',
    'headers',
    'preview_rows',
    'summary',
    'error_message',
    'created_by',
    'processed_at',
])]
class ReportImport extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'total_rows' => 'integer',
            'headers' => 'array',
            'preview_rows' => 'array',
            'summary' => 'array',
            'created_by' => 'integer',
            'processed_at' => 'datetime',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
