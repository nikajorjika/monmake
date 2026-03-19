<?php

namespace App\Providers;

use App\Contracts\ImageProcessorInterface;
use App\Listeners\GrantStarterCredits;
use App\Services\ApiImageProcessor;
use App\Services\FakeImageProcessor;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(ImageProcessorInterface::class, function () {
            $apiKey = config('services.ai_provider.key');

            if (empty($apiKey)) {
                return new FakeImageProcessor();
            }

            return new ApiImageProcessor(
                apiKey: $apiKey,
                apiUrl: config('services.ai_provider.url'),
            );
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureEvents();
    }

    /**
     * Register event listeners.
     */
    private function configureEvents(): void
    {
        Event::listen(Registered::class, GrantStarterCredits::class);
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
