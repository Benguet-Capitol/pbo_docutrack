<?php

namespace App\Http\Middleware;

use App\Services\RoleService;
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
            ],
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
