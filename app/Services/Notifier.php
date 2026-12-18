<?php

namespace App\Services;

use App\Models\Document;
use App\Models\DocumentTransaction;
use App\Models\User;
use App\Notifications\AppNotice;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

/**
 * The notifications bell: who is told what.
 * - A document forwarded to you, or to an office or municipality (those who receive for offices)
 * - A document you created ended by someone else
 * - A personnel form filed naming you (leave, travel order, pass slip, time slip, tardiness / undertime)
 * - A document you hold near or past its time limit (documents:deadline-reminders, every weekday morning)
 * Nobody is told of their own action. A failure here never stops the action itself.
 */
class Notifier
{
    /** @param iterable<User>|User $users */
    public static function send(iterable|User $users, string $kind, string $title, string $body, ?string $url = null, string $icon = 'fa-bell', ?string $key = null): void
    {
        try {
            $actorId = Auth::id();
            collect($users instanceof User ? [$users] : $users)
                ->filter(fn ($user) => $user instanceof User && $user->id !== $actorId)
                ->unique('id')
                ->each(fn (User $user) => $user->notify(new AppNotice($kind, $title, $body, $url, $icon, $key)));
        } catch (\Throwable $e) {
            Log::warning('Notification not sent: ' . $e->getMessage());
        }
    }

    // ------------------------------------------------------------------ Documents

    public static function documentForwarded(Document $document, DocumentTransaction $transaction): void
    {
        $from = Auth::user()?->name ?? 'Someone';
        $url = self::documentUrl($document);

        if ($transaction->forwarded_to_user_id) {
            self::send(User::find($transaction->forwarded_to_user_id) ?? [], 'document_forwarded', "Document {$document->tracking_no} forwarded to you",
                "{$from} forwarded {$document->document_type}: " . self::short($document->particulars) . '. Receive it when it reaches you.', $url, 'fa-share');

            return;
        }

        // To an office or municipality: those who receive for offices
        $where = $transaction->forwardedToOffice?->office_name ?? $transaction->forwardedToMunicipality?->name ?? 'an office';
        self::send(self::withPermission('documents.receive_office'), 'document_forwarded', "Document {$document->tracking_no} forwarded to {$where}",
            "{$from} forwarded {$document->document_type}: " . self::short($document->particulars) . '. It waits to be received.', $url, 'fa-building');
    }

    public static function documentEnded(Document $document): void
    {
        $creatorId = $document->transactions()->orderBy('id')->value('user_id');
        $by = Auth::user()?->name ?? 'Someone';
        self::send(User::find($creatorId) ?? [], 'document_ended', "Document {$document->tracking_no} ended",
            "{$by} ended the transaction of {$document->document_type}: " . self::short($document->particulars) . '.', self::documentUrl($document), 'fa-flag-checkered');
    }

    // ------------------------------------------------------------------ Personnel forms

    /**
     * A form filed naming these employees: their user accounts are told
     * @param  iterable<int>  $employeeIds
     */
    public static function formFiled(string $form, string $route, string $controlNo, iterable $employeeIds, ?string $date = null, string $icon = 'fa-file-signature'): void
    {
        $users = User::whereIn('employee_id', collect($employeeIds)->filter()->all())->get();
        if ($users->isEmpty()) {
            return;
        }
        $by = Auth::user()?->name ?? 'Someone';
        $year = $date ? substr($date, 0, 4) : null;
        $listUrl = route($route, array_filter(['search' => $controlNo, 'year' => $year]));
        // The list's view permission, e.g. pass-slips.index → pass_slips.view; without it, the user's own Profile
        $permission = str_replace('-', '_', explode('.', $route)[0]) . '.view';

        $users->each(fn (User $user) => self::send($user, 'form_filed', "{$form} {$controlNo} filed for you", "{$by} filed a {$form} naming you.",
            RoleService::hasPermission($user, $permission) ? $listUrl : route('profile.edit'), $icon));
    }

    // ------------------------------------------------------------------ Time limits

    /**
     * Every weekday morning: who holds a document within a working day of its limit, or past it. One reminder per
     * document per holder per day. Returns how many were sent.
     */
    public static function deadlineReminders(?CarbonInterface $now = null): int
    {
        $now = Carbon::instance($now ?? now());
        $sent = 0;

        Document::whereIn('status', ['created', 'forwarded', 'pending'])
            ->with(['transactions' => fn ($q) => $q->orderByDesc('created_at')->orderByDesc('id')])
            ->get()
            ->each(function (Document $document) use ($now, &$sent) {
                $hoursLeft = self::hoursLeft($document, $now);
                if ($hoursLeft === null || $hoursLeft > 24) {
                    return;
                }

                $holder = self::holder($document);
                if (!$holder) {
                    return;
                }

                $key = "deadline:{$document->id}:{$now->toDateString()}";
                if ($holder->notifications()->where('data->key', $key)->exists()) {
                    return;
                }

                $overdue = $hoursLeft <= 0;
                $holder->notify(new AppNotice(
                    'document_deadline',
                    $overdue ? "Document {$document->tracking_no} is overdue" : "Document {$document->tracking_no} is due within a day",
                    "{$document->document_type}: " . self::short($document->particulars) . ($overdue ? '. Its processing time has lapsed.' : '. Less than a working day of its processing time is left.'),
                    self::documentUrl($document),
                    $overdue ? 'fa-triangle-exclamation' : 'fa-hourglass-half',
                    $key,
                ));
                $sent++;
            });

        return $sent;
    }

    /** The processing time limit of a type, in working days (as getProcessingTimeLimit on the Documents page) */
    public static function limitDays(string $type): int
    {
        $type = strtolower(trim($type));

        return match (true) {
            str_contains($type, 'annual') => 25,
            str_contains($type, 'supplemental') => 12,
            str_contains($type, 'proposal') => 12,
            str_contains($type, 'referral') && str_contains($type, 'simple') => 3,
            str_contains($type, 'referral') && str_contains($type, 'complex') => 7,
            str_contains($type, 'referral') && str_contains($type, 'highly technical') => 20,
            default => 30,
        };
    }

    /**
     * Working hours left on a document (as getTimeLeftInfo on the Documents page): its limit less the weekday hours
     * since it was created, not counting the time it spent with an office or municipality. Null when it has no history.
     */
    public static function hoursLeft(Document $document, CarbonInterface $now): ?float
    {
        $transactions = $document->transactions->sortByDesc(fn ($t) => [$t->created_at, $t->id])->values(); // newest first
        if ($transactions->isEmpty()) {
            return null;
        }
        $created = Carbon::parse($transactions->last()->created_at);
        $elapsed = self::weekdayHours($created, $now);

        foreach ($transactions as $i => $t) {
            if (!($t->forwarded_to_office_id || $t->forwarded_to_municipality_id) || !str_contains(strtolower($t->action), 'forward')) {
                continue;
            }
            $start = Carbon::parse($t->created_at);
            $end = $now;
            for ($j = $i - 1; $j >= 0; $j--) {
                $next = $transactions[$j];
                $action = strtolower($next->action);
                if (str_contains($action, 'received') || ($next->forwarded_to_user_id && !$next->forwarded_to_office_id && !$next->forwarded_to_municipality_id && str_contains($action, 'forward'))) {
                    $end = Carbon::parse($next->created_at);
                    break;
                }
            }
            if ($start < $now && $end > $created) {
                $elapsed -= self::weekdayHours($start->max($created), $end->min($now));
            }
        }

        return self::limitDays((string) $document->document_type) * 24 - max(0, $elapsed);
    }

    /** Hours between two moments, counting weekdays only */
    public static function weekdayHours(CarbonInterface $from, CarbonInterface $to): float
    {
        $hours = 0.0;
        $current = Carbon::instance($from);
        $to = Carbon::instance($to);
        while ($current < $to) {
            $nextMidnight = $current->copy()->addDay()->startOfDay();
            $until = $nextMidnight < $to ? $nextMidnight : $to;
            if (!$current->isWeekend()) {
                $hours += $current->diffInSeconds($until) / 3600;
            }
            $current = $nextMidnight;
        }

        return $hours;
    }

    /** Who has the document now: the user it was forwarded to (until received), else the one holding it */
    public static function holder(Document $document): ?User
    {
        if ($document->status === 'forwarded') {
            $latest = $document->transactions->first();

            return $latest?->forwarded_to_user_id ? User::find($latest->forwarded_to_user_id) : null;
        }

        return $document->user_id ? User::find($document->user_id) : null;
    }

    // ------------------------------------------------------------------ Helpers

    /** @return Collection<int, User> */
    public static function withPermission(string $permission): Collection
    {
        $roles = collect(RoleService::rolePermissionMap())->filter(fn ($keys) => in_array($permission, $keys, true))->keys();

        return $roles->isEmpty() ? collect() : User::whereIn('usertype', $roles)->get();
    }

    private static function documentUrl(Document $document): string
    {
        return route('documents.index', ['search' => $document->tracking_no]);
    }

    private static function short(?string $text, int $max = 90): string
    {
        $text = trim(preg_replace('/\s+/', ' ', (string) $text));

        return mb_strlen($text) > $max ? mb_substr($text, 0, $max - 1) . '…' : ($text ?: '(no particulars)');
    }
}
