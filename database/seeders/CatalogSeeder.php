<?php

namespace Database\Seeders;

use App\Domains\Core\Models\Area;
use App\Domains\Core\Models\Holiday;
use App\Domains\Core\Models\Position;
use App\Domains\Core\Models\Room;
use App\Domains\Core\Models\Vehicle;
use Illuminate\Database\Seeder;

class CatalogSeeder extends Seeder
{
    /**
     * Seed base organizational and operational catalogs.
     */
    public function run(): void
    {
        $areas = [
            ['name' => 'Corporativo', 'description' => 'Derecho societario, contratos y gobierno corporativo'],
            ['name' => 'Litigio', 'description' => 'Controversias civiles, mercantiles y amparo'],
            ['name' => 'Laboral', 'description' => 'Relaciones laborales, auditorías y litigio laboral'],
            ['name' => 'Fiscal', 'description' => 'Planeación y defensa fiscal'],
            ['name' => 'Administración y RRHH', 'description' => 'Operación interna, finanzas y talento humano'],
        ];

        $areaMap = [];
        foreach ($areas as $areaData) {
            $area = Area::query()->updateOrCreate(
                ['name' => $areaData['name']],
                ['description' => $areaData['description'], 'is_active' => true],
            );
            $areaMap[$area->name] = $area->id;
        }

        $positions = [
            ['name' => 'Socio Director', 'area' => 'Corporativo'],
            ['name' => 'Abogado Líder', 'area' => 'Litigio'],
            ['name' => 'Abogado Senior', 'area' => 'Corporativo'],
            ['name' => 'Abogado Junior', 'area' => 'Laboral'],
            ['name' => 'Pasante Legal', 'area' => 'Fiscal'],
            ['name' => 'Coordinador de RRHH', 'area' => 'Administración y RRHH'],
            ['name' => 'Recepcionista', 'area' => 'Administración y RRHH'],
        ];

        foreach ($positions as $posData) {
            Position::query()->updateOrCreate(
                ['name' => $posData['name']],
                ['area_id' => $areaMap[$posData['area']] ?? null, 'is_active' => true],
            );
        }

        $rooms = [
            ['name' => 'Sala de Juntas Principal', 'location' => 'Piso 2', 'capacity' => 12],
            ['name' => 'Sala de Mediación', 'location' => 'Piso 1', 'capacity' => 6],
            ['name' => 'Sala Privada A', 'location' => 'Piso 1', 'capacity' => 4],
        ];

        foreach ($rooms as $roomData) {
            Room::query()->updateOrCreate(
                ['name' => $roomData['name']],
                [
                    'location' => $roomData['location'],
                    'capacity' => $roomData['capacity'],
                    'is_active' => true,
                ],
            );
        }

        $vehicles = [
            ['name' => 'Sedán Ejecutivo 1', 'plate' => 'INT-101-A', 'brand' => 'Toyota', 'model' => 'Corolla', 'year' => 2024],
            ['name' => 'SUV Corporativa', 'plate' => 'INT-202-B', 'brand' => 'Honda', 'model' => 'CR-V', 'year' => 2025],
        ];

        foreach ($vehicles as $vehicleData) {
            Vehicle::query()->updateOrCreate(
                ['plate' => $vehicleData['plate']],
                [
                    'name' => $vehicleData['name'],
                    'brand' => $vehicleData['brand'],
                    'model' => $vehicleData['model'],
                    'year' => $vehicleData['year'],
                    'is_active' => true,
                ],
            );
        }

        $year = (int) now()->format('Y');
        $holidays = [
            ['name' => 'Año Nuevo', 'date' => "{$year}-01-01", 'is_mandatory' => true],
            ['name' => 'Día de la Constitución', 'date' => "{$year}-02-02", 'is_mandatory' => true],
            ['name' => 'Natalicio de Benito Juárez', 'date' => "{$year}-03-16", 'is_mandatory' => true],
            ['name' => 'Día del Trabajo', 'date' => "{$year}-05-01", 'is_mandatory' => true],
            ['name' => 'Día de la Independencia', 'date' => "{$year}-09-16", 'is_mandatory' => true],
            ['name' => 'Revolución Mexicana', 'date' => "{$year}-11-16", 'is_mandatory' => true],
            ['name' => 'Navidad', 'date' => "{$year}-12-25", 'is_mandatory' => true],
        ];

        foreach ($holidays as $holidayData) {
            Holiday::query()->updateOrCreate(
                ['date' => $holidayData['date']],
                ['name' => $holidayData['name'], 'is_mandatory' => $holidayData['is_mandatory']],
            );
        }
    }
}
