<?php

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
        Schema::create('employee_month_votes', function (Blueprint $table) {
            $table->id();
            $table->string('period', 7)->index();
            $table->foreignId('voter_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('candidate_id')->constrained('users')->cascadeOnDelete();
            $table->text('reason')->nullable();
            $table->timestamps();

            $table->unique(['period', 'voter_id', 'candidate_id']);
        });

        Schema::create('employee_month_winners', function (Blueprint $table) {
            $table->id();
            $table->string('period', 7)->unique();
            $table->foreignId('winner_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedInteger('votes_count')->default(0);
            $table->foreignId('published_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('published_at');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('employee_month_winners');
        Schema::dropIfExists('employee_month_votes');
    }
};
