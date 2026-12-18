<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Controllers\ExportController;
use App\Models\ActivityLog;
use App\Services\XlsxWriter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ActivityLogController extends Controller
{
    /**
     * Paginated, filterable list of activity log entries (newest first).
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $this->validated($request);

        try {
            return response()->json($this->query($validated)->paginate($validated['per_page'] ?? 50));
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Every entry matching the list's filters (not only the page on screen) as an Excel file.
     */
    public function export(Request $request): BinaryFileResponse
    {
        $validated = $this->validated($request);

        $rows = $this->query($validated)->limit(XlsxWriter::MAX_ROWS)->get()->map(fn (ActivityLog $log) => [
            $log->created_at?->format('Y-m-d g:i:s A'),
            $log->user_name ?: 'System',
            $log->usertype,
            $log->module,
            ucfirst((string) $log->action),
            $log->subject_label,
            $log->description,
            $log->ip_address,
        ])->all();

        $filters = collect([
            $validated['module'] ?? null,
            isset($validated['action']) ? ucfirst($validated['action']) : null,
            isset($validated['date_from']) || isset($validated['date_to']) ? trim(($validated['date_from'] ?? '…') . ' to ' . ($validated['date_to'] ?? '…')) : null,
            isset($validated['search']) ? "\"{$validated['search']}\"" : null,
        ])->filter()->implode(' · ');

        return ExportController::download('Activity Logs', ['Date & Time', 'User', 'Role', 'Module', 'Action', 'Record', 'Description', 'IP Address'], $rows, $filters ?: null);
    }

    /**
     * Distinct modules, actions and users for the filter dropdowns.
     */
    public function filters(): JsonResponse
    {
        return response()->json([
            'modules' => ActivityLog::query()->distinct()->orderBy('module')->pluck('module'),
            'actions' => ActivityLog::query()->distinct()->orderBy('action')->pluck('action'),
            'users' => ActivityLog::query()
                ->whereNotNull('user_id')
                ->select('user_id', 'user_name')
                ->distinct()
                ->orderBy('user_name')
                ->get()
                ->unique('user_id')
                ->values(),
        ]);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'module' => 'nullable|string',
            'action' => 'nullable|string',
            'user_id' => 'nullable|integer',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date',
            'search' => 'nullable|string|max:255',
            'per_page' => 'nullable|integer|min:5|max:200',
        ]);
    }

    /** The list's filters, newest first */
    private function query(array $validated): Builder
    {
        return ActivityLog::query()
            ->when($validated['module'] ?? null, fn ($q, $module) => $q->where('module', $module))
            ->when($validated['action'] ?? null, fn ($q, $action) => $q->where('action', $action))
            ->when($validated['user_id'] ?? null, fn ($q, $userId) => $q->where('user_id', $userId))
            ->when($validated['date_from'] ?? null, fn ($q, $from) => $q->whereDate('created_at', '>=', $from))
            ->when($validated['date_to'] ?? null, fn ($q, $to) => $q->whereDate('created_at', '<=', $to))
            ->when($validated['search'] ?? null, function ($q, $search) {
                $q->where(function ($q) use ($search) {
                    $q->where('description', 'like', "%{$search}%")
                        ->orWhere('subject_label', 'like', "%{$search}%")
                        ->orWhere('user_name', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('id');
    }
}
