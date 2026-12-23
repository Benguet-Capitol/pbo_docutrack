<?php

namespace App\Support;

use App\Models\User;
use Carbon\CarbonInterface;

/**
 * The holiday season look (config/season.php, as on pbo-registryV2): on by itself in a window crossing the new year
 * (Dec 1 – Jan 6 by default), off after; each user may turn it off under Profile (users.holiday_look = false).
 */
class Season
{
    public static function inWindow(?CarbonInterface $date = null): bool
    {
        if (! config('season.enabled')) {
            return false;
        }
        $day = ($date ?? now())->format('m-d');
        [$start, $end] = [(string) config('season.start'), (string) config('season.end')];

        return $start <= $end ? ($day >= $start && $day <= $end) : ($day >= $start || $day <= $end);
    }

    /** Turned off by the user (null or a missing column before `migrate` = on) */
    public static function optedOut(User $user): bool
    {
        return $user->holiday_look === false;
    }

    /** Shared with every page; null outside the window. new_year = the year being welcomed (next year in December). */
    public static function forPage(?User $user): ?array
    {
        if (! self::inWindow()) {
            return null;
        }
        $now = now();

        return [
            'active' => ! ($user && self::optedOut($user)),
            'new_year' => (int) $now->format('n') === 12 ? $now->year + 1 : $now->year,
            'ends' => (string) config('season.end'),
        ];
    }
}
