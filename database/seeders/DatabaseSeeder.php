<?php

namespace Database\Seeders;

use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Notifications\IntranetNotification;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $users = [
            [
                'name' => 'Dirección General',
                'email' => 'admin@intranet.local',
                'role' => UserRole::SuperAdmin,
            ],
            [
                'name' => 'Recursos Humanos',
                'email' => 'rrhh@intranet.local',
                'role' => UserRole::HrAdmin,
            ],
            [
                'name' => 'Abogado Líder',
                'email' => 'lider@intranet.local',
                'role' => UserRole::TeamLead,
            ],
            [
                'name' => 'Colaborador Legal',
                'email' => 'colaborador@intranet.local',
                'role' => UserRole::Collaborator,
            ],
            [
                'name' => 'Recepción',
                'email' => 'recepcion@intranet.local',
                'role' => UserRole::Reception,
            ],
        ];

        foreach ($users as $data) {
            User::query()->updateOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'password' => Hash::make('password'),
                    'role' => $data['role'],
                    'is_active' => true,
                    'email_verified_at' => now(),
                ],
            );
        }

        $this->call([
            CatalogSeeder::class,
            TeamSeeder::class,
            QuoteSeeder::class,
        ]);

        $admin = User::query()->where('email', 'admin@intranet.local')->first();
        if ($admin && $admin->notifications()->count() === 0) {
            $admin->notify(new IntranetNotification(
                title: 'Bienvenido a Intranet v2',
                message: 'El núcleo organizacional de la Etapa 1 está configurado y listo para operar.',
                category: 'system',
                actionUrl: '/directorio',
            ));
        }
    }
}
