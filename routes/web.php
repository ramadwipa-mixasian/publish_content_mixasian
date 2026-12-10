<?php

use App\Http\Controllers\ClientContentController;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\ClientMetaController;
use App\Http\Controllers\ClientWorkspaceController;
use App\Http\Controllers\UserController;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

Route::get('/', fn (Request $request): RedirectResponse => to_route(
    $request->user() ? 'dashboard' : 'login',
))->name('home');

Route::middleware('auth')->group(function () {
    Route::get('dashboard', fn (): Response => Inertia::render('dashboard', [
        'today' => now('Asia/Makassar')->format('l d-m-Y'),
    ]))->name('dashboard');

    Route::resource('clients', ClientController::class)->only('index');

    Route::prefix('clients/{client}')->name('clients.')->middleware('can:view-client,client')->scopeBindings()->group(function () {
        Route::get('/', [ClientWorkspaceController::class, 'show'])->name('show');
        Route::post('content', [ClientContentController::class, 'store'])->name('content.store');
        Route::patch('content/{contentItem}', [ClientContentController::class, 'update'])->name('content.update');
        Route::put('content/{contentItem}/schedule', [ClientContentController::class, 'schedule'])->name('content.schedule');
        Route::delete('content/{contentItem}', [ClientContentController::class, 'destroy'])
            ->middleware('can:manage-workspace')->name('content.destroy');
        Route::get('content/{contentItem}/media/{asset}', [ClientContentController::class, 'media'])
            ->where('asset', 'cover|[0-9]')->name('content.media');
    });

    Route::middleware('can:manage-workspace')->group(function () {
        Route::resource('clients', ClientController::class)->only(['store', 'update', 'destroy']);
        Route::put('clients/{client}/weekly-schedule', [ClientWorkspaceController::class, 'updateSchedule'])->name('clients.weekly-schedule.update');
        Route::patch('clients/{client}/status', [ClientWorkspaceController::class, 'updateStatus'])->name('clients.status.update');
        Route::get('meta/callback', [ClientMetaController::class, 'callback'])
            ->name('clients.meta.callback')
            ->middleware('throttle:12,1')->block(90, 10);

        Route::prefix('clients/{client}/meta')->name('clients.meta.')->group(function () {
            Route::get('/', [ClientMetaController::class, 'show'])->name('show');
            Route::post('connect', [ClientMetaController::class, 'start'])->name('start')->middleware('throttle:12,1')->block();
            Route::post('/', [ClientMetaController::class, 'store'])->name('store')->middleware('throttle:12,1')->block();
            Route::post('check', [ClientMetaController::class, 'check'])->name('check')->middleware('throttle:12,1');
            Route::delete('/', [ClientMetaController::class, 'destroy'])->name('destroy')->block();
        });

        Route::resource('users', UserController::class)->only(['index', 'store']);
        Route::put('users/{user}/clients', [UserController::class, 'updateClients'])->name('users.clients.update');
    });
});

require __DIR__.'/settings.php';
