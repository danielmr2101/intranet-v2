<?php

namespace App\Console\Commands;

use App\Domains\Clientes\Models\Client;
use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Notifications\IntranetNotification;
use App\Domains\Proyectos\Enums\TaskStatus;
use App\Domains\Proyectos\Models\TeamTask;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;

class SendDailyRemindersCommand extends Command
{
    protected $signature = 'intranet:daily-reminders';

    protected $description = 'Envía recordatorios diarios de cumpleaños de clientes y actividades por vencer';

    public function handle(): int
    {
        $today = CarbonImmutable::today();
        $tomorrow = $today->addDay();
        $sentCount = 0;

        // 1. Cumpleaños / aniversarios de clientes hoy
        $receptionUsers = User::query()
            ->where('is_active', true)
            ->where('role', UserRole::Reception->value)
            ->get();

        $clientsToday = Client::query()
            ->where('is_active', true)
            ->whereNotNull('special_date')
            ->with('responsible')
            ->get()
            ->filter(fn (Client $c) => $c->daysUntilSpecialDate($today) === 0
                && $c->last_congratulated_year !== $today->year);

        foreach ($clientsToday as $client) {
            $recipients = collect($receptionUsers);
            if ($client->responsible && $client->responsible->is_active) {
                $recipients->push($client->responsible);
            }

            $label = $client->special_date_label ?: 'Cumpleaños';
            foreach ($recipients->unique('id') as $recipient) {
                $recipient->notify(new IntranetNotification(
                    title: "Hoy es {$label} de {$client->name}",
                    message: $client->preferences
                        ? "Cliente {$client->tier->label()} · Preferencias: {$client->preferences}"
                        : "Cliente {$client->tier->label()} · No olvides felicitarlo hoy.",
                    category: 'system',
                    actionUrl: '/clientes',
                ));
                $sentCount++;
            }
        }

        // 2. Actividades de Mi Equipo que vencen hoy o mañana
        $tasksDueSoon = TeamTask::query()
            ->whereNotNull('assignee_id')
            ->where('status', '!=', TaskStatus::Completed->value)
            ->whereDate('end_date', '>=', $today->toDateString())
            ->whereDate('end_date', '<=', $tomorrow->toDateString())
            ->with(['assignee', 'project:id,name'])
            ->get();

        foreach ($tasksDueSoon as $task) {
            if (! $task->assignee || ! $task->assignee->is_active) {
                continue;
            }

            $when = $task->end_date->isSameDay($today) ? 'hoy' : 'mañana';
            $task->assignee->notify(new IntranetNotification(
                title: "Actividad vence {$when}: {$task->title}",
                message: 'Proyecto: '.($task->project?->name ?? 'Mi Equipo')." · Avance actual: {$task->progress}%",
                category: 'system',
                actionUrl: '/mi-equipo',
            ));
            $sentCount++;
        }

        $this->info("Recordatorios enviados: {$sentCount}");

        return self::SUCCESS;
    }
}
