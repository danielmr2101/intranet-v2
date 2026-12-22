<?php

use App\Domains\OperacionesRRHH\Enums\VehicleReservationStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('vehicle_reservations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vehicle_id')->constrained('vehicles')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('purpose', 200);
            $table->string('destination', 160)->nullable();
            $table->dateTime('starts_at')->index();
            $table->dateTime('ends_at')->index();
            $table->string('status')->default(VehicleReservationStatus::Reserved->value)->index();
            $table->unsignedInteger('km_out')->nullable();
            $table->unsignedTinyInteger('fuel_out')->nullable();
            $table->timestamp('checked_out_at')->nullable();
            $table->unsignedInteger('km_in')->nullable();
            $table->unsignedTinyInteger('fuel_in')->nullable();
            $table->timestamp('checked_in_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('vehicle_reservations');
    }
};
