<?php

use App\Http\Controllers\Agenda\AppointmentController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Clientes\ClientController;
use App\Http\Controllers\Comunicacion\ChatController;
use App\Http\Controllers\Comunicacion\EmployeeOfMonthController;
use App\Http\Controllers\Comunicacion\MotivationalQuoteController;
use App\Http\Controllers\Core\AuditLogController;
use App\Http\Controllers\Core\CatalogController;
use App\Http\Controllers\Core\DirectoryController;
use App\Http\Controllers\Core\GlobalSearchController;
use App\Http\Controllers\Core\HomeController;
use App\Http\Controllers\Core\NotificationController;
use App\Http\Controllers\Core\ProfileController;
use App\Http\Controllers\Core\TeamController;
use App\Http\Controllers\Core\UserController;
use App\Http\Controllers\Documentos\DocumentController;
use App\Http\Controllers\OperacionesRRHH\ExpenseRequestController;
use App\Http\Controllers\OperacionesRRHH\LeaveRequestController;
use App\Http\Controllers\OperacionesRRHH\VehicleReservationController;
use App\Http\Controllers\Proyectos\MyTeamController;
use App\Http\Controllers\Recepcion\KioskController;
use App\Http\Controllers\Recepcion\ReceptionController;
use App\Http\Controllers\Recepcion\SurveyController;
use App\Http\Controllers\Reportes\ReportController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:60,1')->group(function () {
    Route::get('/pantalla-sala', [KioskController::class, 'screen'])->name('kiosk.screen');
    Route::get('/encuesta/{token}', [SurveyController::class, 'show'])->name('survey.show');
    Route::post('/encuesta/{token}', [SurveyController::class, 'store'])->name('survey.store');
});

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthenticatedSessionController::class, 'create'])->name('login');
    Route::post('/login', [AuthenticatedSessionController::class, 'store'])->middleware('throttle:login');
});

Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])->name('logout');

    Route::get('/', [HomeController::class, 'index'])->name('home');
    Route::get('/buscar', GlobalSearchController::class)->name('global-search');

    Route::get('/catalogos', [CatalogController::class, 'index'])->name('catalogs.index');
    Route::post('/catalogos/{catalog}', [CatalogController::class, 'store'])->name('catalogs.store');
    Route::put('/catalogos/{catalog}/{id}', [CatalogController::class, 'update'])->name('catalogs.update');
    Route::delete('/catalogos/{catalog}/{id}', [CatalogController::class, 'destroy'])->name('catalogs.destroy');

    Route::get('/equipos', [TeamController::class, 'index'])->name('teams.index');
    Route::post('/equipos', [TeamController::class, 'store'])->name('teams.store');
    Route::put('/equipos/{team}', [TeamController::class, 'update'])->name('teams.update');
    Route::delete('/equipos/{team}', [TeamController::class, 'destroy'])->name('teams.destroy');

    Route::get('/directorio', [DirectoryController::class, 'index'])->name('directory.index');
    Route::put('/directorio/{user}/organizacion', [DirectoryController::class, 'updateOrg'])->name('directory.update-org');

    Route::get('/frases', [MotivationalQuoteController::class, 'index'])->name('quotes.index');
    Route::post('/frases', [MotivationalQuoteController::class, 'store'])->name('quotes.store');
    Route::put('/frases/{quote}', [MotivationalQuoteController::class, 'update'])->name('quotes.update');
    Route::delete('/frases/{quote}', [MotivationalQuoteController::class, 'destroy'])->name('quotes.destroy');

    Route::get('/notificaciones', [NotificationController::class, 'index'])->name('notifications.index');
    Route::post('/notificaciones/leer-todas', [NotificationController::class, 'markAllAsRead'])->name('notifications.read-all');
    Route::post('/notificaciones/{notification}/leer', [NotificationController::class, 'markAsRead'])->name('notifications.read');

    Route::get('/agenda', [AppointmentController::class, 'index'])->name('agenda.index');
    Route::post('/agenda', [AppointmentController::class, 'store'])->name('agenda.store');
    Route::put('/agenda/{appointment}', [AppointmentController::class, 'update'])->name('agenda.update');
    Route::post('/agenda/{appointment}/cancelar', [AppointmentController::class, 'cancel'])->name('agenda.cancel');
    Route::post('/agenda/{appointment}/estado', [AppointmentController::class, 'updateStatus'])->name('agenda.status');

    Route::get('/recepcion', [ReceptionController::class, 'index'])->name('reception.index');
    Route::post('/recepcion/llamadas', [ReceptionController::class, 'storeCall'])->name('reception.calls.store');
    Route::post('/recepcion/llamadas/{call}/ruleta', [ReceptionController::class, 'spinRoulette'])->name('reception.calls.roulette');
    Route::post('/recepcion/llamadas/{call}/estado', [ReceptionController::class, 'updateCallStatus'])->name('reception.calls.status');
    Route::post('/recepcion/notas', [ReceptionController::class, 'storeNote'])->name('reception.notes.store');
    Route::post('/recepcion/notas/{note}/fijar', [ReceptionController::class, 'togglePinNote'])->name('reception.notes.pin');
    Route::delete('/recepcion/notas/{note}', [ReceptionController::class, 'destroyNote'])->name('reception.notes.destroy');

    Route::get('/kiosco/publicidad', [KioskController::class, 'adsIndex'])->name('kiosk.ads.index');
    Route::post('/kiosco/publicidad', [KioskController::class, 'storeAd'])->name('kiosk.ads.store');
    Route::post('/kiosco/publicidad/{ad}/estado', [KioskController::class, 'toggleAd'])->name('kiosk.ads.toggle');
    Route::delete('/kiosco/publicidad/{ad}', [KioskController::class, 'destroyAd'])->name('kiosk.ads.destroy');

    Route::get('/chat', [ChatController::class, 'index'])->name('chat.index');
    Route::get('/chat/widget', [ChatController::class, 'widgetSummary'])->name('chat.widget');
    Route::post('/chat/directo', [ChatController::class, 'startDirect'])->name('chat.direct');
    Route::post('/chat/{channel}/mensajes', [ChatController::class, 'storeMessage'])->name('chat.messages.store');

    Route::get('/empleado-del-mes', [EmployeeOfMonthController::class, 'index'])->name('employee-month.index');
    Route::post('/empleado-del-mes/votar', [EmployeeOfMonthController::class, 'vote'])->name('employee-month.vote');
    Route::post('/empleado-del-mes/publicar', [EmployeeOfMonthController::class, 'publishWinner'])->name('employee-month.publish');

    Route::get('/vacaciones', [LeaveRequestController::class, 'index'])->name('leaves.index');
    Route::post('/vacaciones', [LeaveRequestController::class, 'store'])->name('leaves.store');
    Route::post('/vacaciones/{leaveRequest}/aprobar', [LeaveRequestController::class, 'approve'])->name('leaves.approve');
    Route::post('/vacaciones/{leaveRequest}/rechazar', [LeaveRequestController::class, 'reject'])->name('leaves.reject');

    Route::get('/viaticos', [ExpenseRequestController::class, 'index'])->name('expenses.index');
    Route::post('/viaticos', [ExpenseRequestController::class, 'store'])->name('expenses.store');
    Route::post('/viaticos/{expenseRequest}/aprobar', [ExpenseRequestController::class, 'approve'])->name('expenses.approve');
    Route::post('/viaticos/{expenseRequest}/rechazar', [ExpenseRequestController::class, 'reject'])->name('expenses.reject');
    Route::post('/viaticos/{expenseRequest}/comprobantes', [ExpenseRequestController::class, 'uploadReceipt'])->name('expenses.receipts.store');
    Route::post('/viaticos/{expenseRequest}/cerrar', [ExpenseRequestController::class, 'settle'])->name('expenses.settle');
    Route::get('/viaticos/comprobantes/{receipt}/{type}', [ExpenseRequestController::class, 'downloadReceipt'])
        ->whereIn('type', ['pdf', 'xml'])
        ->name('expenses.receipts.download');

    Route::get('/flotilla', [VehicleReservationController::class, 'index'])->name('fleet.index');
    Route::post('/flotilla', [VehicleReservationController::class, 'store'])->name('fleet.store');
    Route::post('/flotilla/{reservation}/check-out', [VehicleReservationController::class, 'checkOut'])->name('fleet.checkout');
    Route::post('/flotilla/{reservation}/check-in', [VehicleReservationController::class, 'checkIn'])->name('fleet.checkin');
    Route::post('/flotilla/{reservation}/cancelar', [VehicleReservationController::class, 'cancel'])->name('fleet.cancel');

    Route::get('/documentos', [DocumentController::class, 'index'])->name('documents.index');
    Route::post('/documentos/carpetas', [DocumentController::class, 'storeFolder'])->name('documents.folders.store');
    Route::post('/documentos', [DocumentController::class, 'storeDocument'])->name('documents.store');
    Route::post('/documentos/{document}/versiones', [DocumentController::class, 'uploadVersion'])->name('documents.versions.store');
    Route::delete('/documentos/{document}', [DocumentController::class, 'destroyDocument'])->name('documents.destroy');
    Route::get('/documentos/versiones/{version}/vista-previa', [DocumentController::class, 'preview'])->name('documents.versions.preview');
    Route::get('/documentos/versiones/{version}/descargar', [DocumentController::class, 'download'])->name('documents.versions.download');

    Route::get('/reportes', [ReportController::class, 'index'])->name('reports.index');
    Route::post('/reportes/importar', [ReportController::class, 'import'])->name('reports.import');
    Route::get('/reportes/exportar/excel', [ReportController::class, 'exportExcel'])->name('reports.export.excel');
    Route::get('/reportes/exportar/pdf', [ReportController::class, 'exportPdf'])->name('reports.export.pdf');

    Route::get('/usuarios', [UserController::class, 'index'])->name('users.index');
    Route::post('/usuarios', [UserController::class, 'store'])->name('users.store');
    Route::put('/usuarios/{user}', [UserController::class, 'update'])->name('users.update');
    Route::post('/usuarios/{user}/estado', [UserController::class, 'toggleActive'])->name('users.toggle');

    Route::get('/perfil', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::put('/perfil', [ProfileController::class, 'update'])->name('profile.update');

    Route::get('/auditoria', [AuditLogController::class, 'index'])->name('audit.index');

    Route::get('/mi-equipo', [MyTeamController::class, 'index'])->name('my-team.index');
    Route::post('/mi-equipo/proyectos', [MyTeamController::class, 'storeProject'])->name('my-team.projects.store');
    Route::put('/mi-equipo/proyectos/{project}', [MyTeamController::class, 'updateProject'])->name('my-team.projects.update');
    Route::delete('/mi-equipo/proyectos/{project}', [MyTeamController::class, 'destroyProject'])->name('my-team.projects.destroy');
    Route::post('/mi-equipo/proyectos/{project}/actividades', [MyTeamController::class, 'storeTask'])->name('my-team.tasks.store');
    Route::put('/mi-equipo/actividades/{task}', [MyTeamController::class, 'updateTask'])->name('my-team.tasks.update');
    Route::post('/mi-equipo/actividades/{task}/avance', [MyTeamController::class, 'updateTaskProgress'])->name('my-team.tasks.progress');
    Route::delete('/mi-equipo/actividades/{task}', [MyTeamController::class, 'destroyTask'])->name('my-team.tasks.destroy');
    Route::post('/mi-equipo/proyectos/{project}/hitos', [MyTeamController::class, 'storeMilestone'])->name('my-team.milestones.store');
    Route::post('/mi-equipo/hitos/{milestone}/toggle', [MyTeamController::class, 'toggleMilestone'])->name('my-team.milestones.toggle');
    Route::delete('/mi-equipo/hitos/{milestone}', [MyTeamController::class, 'destroyMilestone'])->name('my-team.milestones.destroy');

    Route::get('/clientes', [ClientController::class, 'index'])->name('clients.index');
    Route::get('/clientes/{client}/historial', [ClientController::class, 'history'])->name('clients.history');
    Route::post('/clientes', [ClientController::class, 'store'])->name('clients.store');
    Route::put('/clientes/{client}', [ClientController::class, 'update'])->name('clients.update');
    Route::post('/clientes/{client}/felicitar', [ClientController::class, 'congratulate'])->name('clients.congratulate');
    Route::delete('/clientes/{client}', [ClientController::class, 'destroy'])->name('clients.destroy');
});
