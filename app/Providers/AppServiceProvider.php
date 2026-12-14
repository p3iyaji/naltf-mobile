<?php

namespace App\Providers;

use App\Auth\Providers\NassUserProvider;
use App\Services\NassLibraryService;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\Auth;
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
        Paginator::useTailwind();

        Auth::provider('nass', function ($app, array $config) {
            return new NassUserProvider($app->make(NassLibraryService::class));
        });
    }
}
