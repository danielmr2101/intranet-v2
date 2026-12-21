<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Home', [
        'appName' => config('app.name', 'Intranet v2'),
        'modules' => [
            'Core',
            'Agenda',
            'Recepcion',
            'Comunicacion',
            'OperacionesRRHH',
            'Documentos',
            'Reportes',
        ],
    ]);
});
