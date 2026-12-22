<?php

namespace App\Domains\Comunicacion\Actions;

use App\Domains\Comunicacion\Models\MotivationalQuote;

class DeleteQuoteAction
{
    public function execute(MotivationalQuote $quote): void
    {
        $quote->delete();
    }
}
