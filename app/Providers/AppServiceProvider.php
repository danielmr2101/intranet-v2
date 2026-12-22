<?php

namespace App\Providers;

use App\Domains\Agenda\Models\Appointment;
use App\Domains\Agenda\Policies\AppointmentPolicy;
use App\Domains\Comunicacion\Models\ChatChannel;
use App\Domains\Comunicacion\Models\MotivationalQuote;
use App\Domains\Comunicacion\Policies\ChatChannelPolicy;
use App\Domains\Comunicacion\Policies\MotivationalQuotePolicy;
use App\Domains\Core\Enums\UserRole;
use App\Domains\Core\Models\Team;
use App\Domains\Core\Policies\TeamPolicy;
use App\Domains\Core\Policies\UserPolicy;
use App\Domains\Documentos\Models\Document;
use App\Domains\Documentos\Models\DocumentFolder;
use App\Domains\Documentos\Policies\DocumentFolderPolicy;
use App\Domains\Documentos\Policies\DocumentPolicy;
use App\Domains\OperacionesRRHH\Models\ExpenseRequest;
use App\Domains\OperacionesRRHH\Models\LeaveRequest;
use App\Domains\OperacionesRRHH\Models\VehicleReservation;
use App\Domains\OperacionesRRHH\Policies\ExpenseRequestPolicy;
use App\Domains\OperacionesRRHH\Policies\LeaveRequestPolicy;
use App\Domains\OperacionesRRHH\Policies\VehicleReservationPolicy;
use App\Domains\Recepcion\Models\IncomingCall;
use App\Domains\Recepcion\Policies\ReceptionPolicy;
use App\Models\User;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::policy(User::class, UserPolicy::class);
        Gate::policy(Team::class, TeamPolicy::class);
        Gate::policy(MotivationalQuote::class, MotivationalQuotePolicy::class);
        Gate::policy(Appointment::class, AppointmentPolicy::class);
        Gate::policy(IncomingCall::class, ReceptionPolicy::class);
        Gate::policy(ChatChannel::class, ChatChannelPolicy::class);
        Gate::policy(LeaveRequest::class, LeaveRequestPolicy::class);
        Gate::policy(ExpenseRequest::class, ExpenseRequestPolicy::class);
        Gate::policy(VehicleReservation::class, VehicleReservationPolicy::class);
        Gate::policy(DocumentFolder::class, DocumentFolderPolicy::class);
        Gate::policy(Document::class, DocumentPolicy::class);

        Gate::define('access-admin', fn (User $user): bool => $user->is_active && $user->isSuperAdmin());
        Gate::define('manage-hr', fn (User $user): bool => $user->is_active && $user->isHrOrAdmin());
        Gate::define('manage-catalogs', fn (User $user): bool => $user->is_active && $user->isHrOrAdmin());
        Gate::define('manage-reception', fn (User $user): bool => $user->is_active && $user->hasRole(
            UserRole::SuperAdmin,
            UserRole::HrAdmin,
            UserRole::Reception,
        ));
        Gate::define('view-reports', fn (User $user): bool => $user->is_active && $user->hasRole(
            UserRole::SuperAdmin,
            UserRole::HrAdmin,
            UserRole::TeamLead,
        ));
        Gate::define('manage-team', fn (User $user): bool => $user->is_active && $user->hasRole(
            UserRole::SuperAdmin,
            UserRole::HrAdmin,
            UserRole::TeamLead,
        ));

        RateLimiter::for('login', function (Request $request): Limit {
            $email = mb_strtolower((string) $request->input('email'));

            return Limit::perMinute(5)->by($email.'|'.$request->ip());
        });
    }
}
