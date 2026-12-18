<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\User;
use App\Services\Notifier;
use App\Services\RoleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;

/**
 * The notifications bell: the user's latest notifications, and marking them read. Only ever the signed-in user's own.
 */
class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'unread' => $user->unreadNotifications()->count(),
            'items' => $user->notifications()->latest()->limit(30)->get()->map(fn (DatabaseNotification $n) => [
                'id' => $n->id,
                ...$n->data,
                'read' => $n->read_at !== null,
                'at' => $n->created_at?->toIso8601String(),
            ]),
            'pending' => RoleService::hasPermission($user, 'documents.view') ? $this->pending($user) : null,
        ]);
    }

    /**
     * "Waiting on you" (the top of the bell): the documents waiting on this user, most urgent first.
     * To receive: forwarded to them · Pending: received, being worked on · To forward: created, not yet forwarded
     */
    private function pending(User $user): array
    {
        $now = now();

        return Document::whereIn('status', ['created', 'forwarded', 'pending'])
            ->where(fn ($q) => $q->where(fn ($q) => $q->whereIn('status', ['created', 'pending'])->where('user_id', $user->id))
                ->orWhere('status', 'forwarded'))
            ->with(['transactions' => fn ($q) => $q->orderByDesc('created_at')->orderByDesc('id')])
            ->get()
            ->map(function (Document $document) use ($user, $now) {
                $latest = $document->transactions->first();
                $state = match (true) {
                    $document->status === 'forwarded' && $latest?->forwarded_to_user_id === $user->id => 'To receive',
                    $document->status === 'pending' && $document->user_id === $user->id => 'Pending',
                    $document->status === 'created' && $document->user_id === $user->id => 'To forward',
                    default => null,
                };
                if (!$state) {
                    return null;
                }
                $limit = Notifier::limitDays((string) $document->document_type) * 24;
                $left = Notifier::hoursLeft($document, $now) ?? $limit;

                return [
                    'id' => $document->id,
                    'tracking_no' => $document->tracking_no,
                    'document_type' => $document->document_type,
                    'particulars' => $document->particulars,
                    'state' => $state,
                    'since' => ($latest?->created_at ?? $document->created_at)?->toIso8601String(),
                    'lapsed' => $left <= 0,
                    'used' => $limit > 0 ? round(100 * ($limit - $left) / $limit) : 0,
                    'left' => self::leftText($left),
                    'url' => route('documents.index', ['search' => $document->tracking_no]),
                ];
            })
            ->filter()
            ->sortBy([['lapsed', 'desc'], ['used', 'desc']])
            ->values()
            ->all();
    }

    /** Working time left as on the Documents page: "3 days 4 hrs", "5 hrs", or "Overdue" */
    private static function leftText(float $hours): string
    {
        if ($hours <= 0) {
            return 'Overdue';
        }
        $days = intdiv((int) floor($hours), 24);
        $rest = (int) round($hours - $days * 24);

        return trim(($days ? "{$days} day" . ($days === 1 ? '' : 's') : '') . ($rest ? " {$rest} hr" . ($rest === 1 ? '' : 's') : '')) . ' left';
    }

    public function read(Request $request, string $id): JsonResponse
    {
        $request->user()->notifications()->whereKey($id)->firstOrFail()->markAsRead();

        return response()->json(['unread' => $request->user()->unreadNotifications()->count()]);
    }

    public function readAll(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return response()->json(['unread' => 0]);
    }
}
