<?php

use App\Http\Controllers\ClientController;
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

    Route::middleware('can:manage-workspace')->group(function () {
        Route::resource('clients', ClientController::class)->only(['store', 'update', 'destroy']);
        Route::resource('users', UserController::class)->only(['index', 'store']);
        Route::put('users/{user}/clients', [UserController::class, 'updateClients'])->name('users.clients.update');
    });
});

require __DIR__.'/settings.php';
