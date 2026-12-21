<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Throwable;

/**
 * Favorites (the star in the top bar, as on pbo-registryV2): the pages and records a user starred, each kept by its
 * address. On every read each one is re-checked against the user's permissions; one they can no longer open is left
 * out of the list (and kept, in case access comes back).
 */
class Favorites
{
    public const KEEP = 25;

    private const TABLE = 'favorites';

    private const ICONS = ['page' => 'fa-file-lines', 'record' => 'fa-bookmark'];

    public static function forUser(User $user): array
    {
        try {
            $rows = DB::table(self::TABLE)->where('user_id', $user->id)->orderBy('id')->limit(self::KEEP)->get();
        } catch (Throwable) {
            return []; // before the favorites table is migrated
        }

        return $rows->filter(fn ($row) => self::canOpen($user, $row->url))->map(fn ($row) => [
            'kind' => $row->kind,
            'title' => $row->label,
            'subtitle' => $row->kind === 'record' ? 'Record' : (str_contains($row->url, '?') ? 'Page, with its search' : 'Page'),
            'icon' => $row->icon ?: self::ICONS[$row->kind] ?? 'fa-star',
            'url' => $row->url,
            'fingerprint' => $row->fingerprint,
        ])->values()->all();
    }

    /** Adds a page or a record; false when the list is full */
    public static function add(User $user, string $kind, string $url, string $label, ?string $icon = null): bool
    {
        $fingerprint = self::fingerprint($url);
        $mine = DB::table(self::TABLE)->where('user_id', $user->id);
        if ((clone $mine)->where('fingerprint', $fingerprint)->exists()) {
            return true;
        }
        if ((clone $mine)->count() >= self::KEEP) {
            return false;
        }
        DB::table(self::TABLE)->insertOrIgnore([
            'user_id' => $user->id,
            'kind' => $kind,
            'url' => $url,
            'label' => mb_substr($label, 0, 255),
            'icon' => $icon,
            'fingerprint' => $fingerprint,
            'created_at' => now(),
        ]);

        return true;
    }

    public static function remove(User $user, string $fingerprint): void
    {
        DB::table(self::TABLE)->where('user_id', $user->id)->where('fingerprint', $fingerprint)->delete();
    }

    public static function rename(User $user, string $fingerprint, string $label): void
    {
        DB::table(self::TABLE)->where('user_id', $user->id)->where('fingerprint', $fingerprint)->update(['label' => mb_substr($label, 0, 255)]);
    }

    /** One per address, so starring twice keeps one */
    public static function fingerprint(string $url): string
    {
        return sha1($url);
    }

    /** Whether the page at this address is one the user may open (its route's permission middleware) */
    public static function canOpen(User $user, string $url): bool
    {
        try {
            $route = Route::getRoutes()->match(Request::create(parse_url($url, PHP_URL_PATH) ?: '/', 'GET'));
        } catch (Throwable) {
            return false; // no such page any more
        }
        foreach ($route->gatherMiddleware() as $middleware) {
            if (is_string($middleware) && str_starts_with($middleware, 'permission:')) {
                $keys = explode(',', substr($middleware, strlen('permission:')));
                if (!collect($keys)->contains(fn ($key) => RoleService::hasPermission($user, $key))) {
                    return false;
                }
            }
        }

        return true;
    }
}
