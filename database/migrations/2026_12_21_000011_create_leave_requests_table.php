<?php

use App\Domains\OperacionesRRHH\Enums\LeaveStatus;
use App\Domains\OperacionesRRHH\Enums\LeaveType;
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
        Schema::table('users', function (Blueprint $table) {
            $table->unsignedSmallInteger('vacation_days_balance')->default(12)->after('manager_id');
        });

        Schema::create('leave_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('type')->default(LeaveType::Vacation->value);
            $table->date('start_date')->index();
            $table->date('end_date')->index();
            $table->unsignedSmallInteger('days_count');
            $table->text('reason')->nullable();
            $table->string('status')->default(LeaveStatus::PendingLeader->value)->index();
            $table->foreignId('leader_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('leader_reviewed_at')->nullable();
            $table->foreignId('hr_reviewer_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('hr_reviewed_at')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('leave_requests');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('vacation_days_balance');
        });
    }
};
