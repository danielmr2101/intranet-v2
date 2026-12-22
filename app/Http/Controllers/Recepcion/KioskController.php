<?php

namespace App\Http\Controllers\Recepcion;

use App\Domains\Agenda\Enums\AppointmentStatus;
use App\Domains\Agenda\Models\Appointment;
use App\Domains\Recepcion\Models\KioskAd;
use App\Domains\Recepcion\Requests\SaveKioskAdRequest;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class KioskController extends Controller
{
    public function screen(): Response
    {
        $waitingAppointments = Appointment::query()
            ->whereDate('starts_at', today())
            ->whereIn('status', [AppointmentStatus::InReception->value, AppointmentStatus::InRoom->value])
            ->with(['room:id,name', 'lawyer:id,name', 'team:id,name,color'])
            ->orderByDesc('updated_at')
            ->get()
            ->map(fn (Appointment $a): array => [
                'id' => $a->id,
                'client_name' => $a->client_name,
                'status' => $a->status->value,
                'status_label' => $a->status->label(),
                'room' => $a->room?->name,
                'lawyer' => $a->lawyer?->name,
                'team_color' => $a->team?->color ?? '#2563eb',
                'starts_label' => $a->starts_at?->format('H:i'),
            ]);

        $calledAppointment = $waitingAppointments->firstWhere('status', AppointmentStatus::InRoom->value);

        $ads = KioskAd::query()
            ->active()
            ->orderBy('display_order')
            ->orderByDesc('id')
            ->get(['id', 'title', 'body', 'image_url']);

        return Inertia::render('Public/KioskScreen', [
            'waitingAppointments' => $waitingAppointments->values(),
            'calledAppointment' => $calledAppointment,
            'ads' => $ads,
        ]);
    }

    public function adsIndex(): Response
    {
        Gate::authorize('manage-reception');

        return Inertia::render('Recepcion/KioskAds', [
            'ads' => KioskAd::query()->orderBy('display_order')->orderByDesc('id')->get(),
        ]);
    }

    public function storeAd(SaveKioskAdRequest $request): RedirectResponse
    {
        KioskAd::query()->create([
            ...$request->validated(),
            'created_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Anuncio de pantalla agregado.');
    }

    public function toggleAd(KioskAd $ad): RedirectResponse
    {
        Gate::authorize('manage-reception');
        $ad->update(['is_active' => ! $ad->is_active]);

        return back();
    }

    public function destroyAd(KioskAd $ad): RedirectResponse
    {
        Gate::authorize('manage-reception');
        $ad->delete();

        return back()->with('success', 'Anuncio eliminado.');
    }
}
