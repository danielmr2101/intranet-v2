<?php

namespace App\Http\Controllers\Recepcion;

use App\Domains\Agenda\Models\Appointment;
use App\Domains\Recepcion\Models\AppointmentSurvey;
use App\Domains\Recepcion\Requests\SubmitSurveyRequest;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class SurveyController extends Controller
{
    public function show(string $token): Response
    {
        $appointment = Appointment::query()
            ->where('qr_token', $token)
            ->with(['lawyer:id,name', 'room:id,name', 'survey'])
            ->firstOrFail();

        return Inertia::render('Public/Survey', [
            'token' => $token,
            'appointment' => [
                'title' => $appointment->title,
                'client_name' => $appointment->client_name,
                'lawyer_name' => $appointment->lawyer?->name,
                'room_name' => $appointment->room?->name,
                'date_label' => $appointment->starts_at?->format('d/m/Y H:i'),
            ],
            'alreadySubmitted' => $appointment->survey !== null,
        ]);
    }

    public function store(SubmitSurveyRequest $request, string $token): RedirectResponse
    {
        $appointment = Appointment::query()
            ->where('qr_token', $token)
            ->with('survey')
            ->firstOrFail();

        if ($appointment->survey === null) {
            AppointmentSurvey::query()->create([
                ...$request->validated(),
                'appointment_id' => $appointment->id,
                'submitted_at' => now(),
            ]);
        }

        return redirect()->route('survey.show', ['token' => $token]);
    }
}
