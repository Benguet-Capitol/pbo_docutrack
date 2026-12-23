<?php

namespace App\Http\Middleware;

use App\Services\Favorites;
use App\Services\RoleService;
use App\Support\Season;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user(),
                'permissions' => $request->user() ? RoleService::getUserPermissions($request->user()) : [],
                // Minutes of no requests before the session ends, for the "about to sign you out" warning (SessionTimeout.vue)
                'session_lifetime' => (int) config('session.lifetime'),
            ],
            // Holiday Season look (App\Support\Season): null outside its dates; active = false when this user turned it off
            'season' => fn () => Season::forPage($request->user()),
            // The star's Favorites in the top bar, each re-checked against the user's permissions ([] before `migrate`)
            'favorites' => fn () => $request->user() ? Favorites::forUser($request->user()) : [],
            // The bell's count on every page (it then refreshes itself)
            'notifications_unread' => function () use ($request) {
                try {
                    return $request->user()?->unreadNotifications()->count() ?? 0;
                } catch (\Throwable) {
                    return 0; // before the notifications table is migrated
                }
            },
        ];
    }
}
