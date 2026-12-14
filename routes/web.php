<?php

use App\Http\Controllers\Admin\AdminAdController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminEventController;
use App\Http\Controllers\Admin\AdminLibraryVisitRegistrationController;
use App\Http\Controllers\Admin\AdminLoginController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('login', [AdminLoginController::class, 'showLoginForm'])->name('login');
    Route::post('login', [AdminLoginController::class, 'login'])->name('login.submit');

    Route::middleware(['auth', 'admin.web'])->group(function () {
        Route::post('logout', [AdminLoginController::class, 'logout'])->name('logout');
        Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');

        Route::resource('ads', AdminAdController::class)->except(['show']);
        Route::get('events/{event}/registrations', [AdminEventController::class, 'registrations'])->name('events.registrations');
        Route::resource('events', AdminEventController::class)->except(['show']);

        Route::resource('library-visit-registrations', AdminLibraryVisitRegistrationController::class)->only(['index', 'edit', 'update', 'destroy']);
    });
});
