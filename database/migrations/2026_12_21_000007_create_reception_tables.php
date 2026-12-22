<?php

use App\Domains\Recepcion\Enums\CallStatus;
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
        Schema::create('incoming_calls', function (Blueprint $table) {
            $table->id();
            $table->string('caller_name');
            $table->string('caller_phone', 30)->nullable();
            $table->string('company')->nullable();
            $table->string('subject');
            $table->text('notes')->nullable();
            $table->foreignId('team_id')->nullable()->constrained('teams')->nullOnDelete();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('assigned_via_roulette')->default(false);
            $table->string('status')->default(CallStatus::Pending->value)->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });

        Schema::create('reception_notes', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('content');
            $table->boolean('is_pinned')->default(false)->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('roulette_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('team_id')->nullable()->constrained('teams')->nullOnDelete();
            $table->foreignId('incoming_call_id')->nullable()->constrained('incoming_calls')->nullOnDelete();
            $table->boolean('was_available')->default(true);
            $table->unsignedInteger('load_at_assignment')->default(0);
            $table->timestamp('assigned_at')->index();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('roulette_logs');
        Schema::dropIfExists('reception_notes');
        Schema::dropIfExists('incoming_calls');
    }
};
