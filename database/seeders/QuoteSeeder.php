<?php

namespace Database\Seeders;

use App\Domains\Comunicacion\Models\MotivationalQuote;
use App\Models\User;
use Illuminate\Database\Seeder;

class QuoteSeeder extends Seeder
{
    /**
     * Seed initial motivational quotes.
     */
    public function run(): void
    {
        $creator = User::query()->where('email', 'rrhh@intranet.local')->first()
            ?? User::query()->where('email', 'admin@intranet.local')->first();

        $quotes = [
            [
                'quote' => 'La excelencia no es un acto, sino un hábito construido en cada detalle del trabajo diario.',
                'author' => 'Aristóteles',
            ],
            [
                'quote' => 'El trabajo en equipo divide las tareas y multiplica los resultados.',
                'author' => 'Proverbio',
            ],
            [
                'quote' => 'La integridad es hacer lo correcto incluso cuando nadie está mirando.',
                'author' => 'C. S. Lewis',
            ],
            [
                'quote' => 'La preparación rigurosa es la mejor aliada de la serenidad frente a cualquier reto.',
                'author' => 'Anónimo',
            ],
            [
                'quote' => 'Cada asunto que atendemos con rigor fortalece la confianza de quienes acuden a nosotros.',
                'author' => 'Dirección General',
            ],
        ];

        foreach ($quotes as $item) {
            MotivationalQuote::query()->updateOrCreate(
                ['quote' => $item['quote']],
                [
                    'author' => $item['author'],
                    'is_active' => true,
                    'created_by' => $creator?->id,
                ],
            );
        }
    }
}
