<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Notifier;
use App\Models\Employee;
use App\Models\Leave;
use App\Models\User;
use App\Services\RoleService;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Leave applications (CS Form No. 6). An application has one control number and can cover several leave types,
 * each with its own dates: every type is its own row (so yearly limits, the Dashboard and reports count per type),
 * and the rows share the control number, employee, filing date and signatories.
 *
 * Leaves are personal data (Data Privacy Act): only users with "leaves.view_all" see everyone's (the HR summary included).
 * Others see and handle only the leaves of the employee linked to their account (users.employee_id).
 */
class LeaveController extends Controller
{
    /** Fields of one leave type in an application */
    private const ENTRY_FIELDS = [
        'type_of_leave', 'number_of_working_days_applied_for', 'is_half_day', 'half_day_period', 'inclusive_dates',
        'off_days', 'within_philippines', 'purpose', 'in_hospital', 'illness', 'completion_type', 'other_type',
    ];

    /** Held while a leave is checked and saved (see oneAtATime) */
    public const FILING_LOCK = 'leaves:filing';

    /**
     * Download the application as a filled CS Form No. 6 (Application for Leave) Excel file.
     */
    public function exportForm(Request $request, Leave $leave, \App\Services\LeaveFormExporter $exporter)
    {
        if (!$this->mayHandle($request->user(), $leave->employee_id)) {
            return response()->json(['error' => 'You can only open your own leaves.'], 403);
        }
        $path = $exporter->export($leave);

        return response()->download($path, $exporter->filename($leave), [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ])->deleteFileAfterSend();
    }

    /**
     * Leave rows; rows with the same control number are one application.
     * - "leaves.view_all" / HR summary: every employee's leaves;
     * - ?scope=locator with the Locator Chart: who is on leave when (employee and dates only; the type shows as "Leave");
     * - anyone else: only their own employee's leaves.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            $viewsAll = $this->viewsAll($user);

            if (!$viewsAll && $request->query('scope') === 'locator' && $user && RoleService::hasPermission($user, 'locator_chart.view')) {
                return response()->json(Leave::latest('id')->get()->map(fn (Leave $leave) => [
                    'id' => $leave->id,
                    'employee_id' => $leave->employee_id,
                    'type_of_leave' => 'Leave',
                    'inclusive_dates' => $leave->inclusive_dates,
                    'off_days' => $leave->off_days,
                    'is_half_day' => $leave->is_half_day,
                    'half_day_period' => $leave->half_day_period,
                    'recommendation' => $leave->recommendation === 'disapproval' ? 'disapproval' : null,
                ]));
            }

            // Salaries only go to those who can open Leaves
            $withSalary = $user && RoleService::hasPermission($user, 'leaves.view');

            $leaves = Leave::with('employee')
                ->when(!$viewsAll, fn ($query) => $query->where('employee_id', $this->ownEmployeeId($user) ?? 0))
                ->latest('id')
                ->get()
                ->map(fn (Leave $leave) => [
                    'id' => $leave->id,
                    'control_no' => $leave->control_no,
                    'employee_id' => $leave->employee_id,
                    'employee' => $leave->employee,
                    // Plain Y-m-d: a Carbon here is sent as UTC, which is the previous day's 16:00 in Manila
                    'date_of_filing' => $leave->date_of_filing?->format('Y-m-d'),
                    'salary' => $withSalary ? $leave->salary : null,
                    'position' => $leave->position,
                ] + $leave->only(self::ENTRY_FIELDS) + $leave->only($this->signatoryFields()) + $leave->only(['recommendation', 'disapproval_reason']) + [
                    'created_at' => $leave->created_at,
                    'updated_at' => $leave->updated_at,
                ]);

            return response()->json($leaves);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Create an application: one row per leave type.
     */
    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $this->validated($request);
            $this->ensureMayFileFor($request->user(), (int) $validated['employee_id']);
            $this->ensureCompleteEntries($validated);
            $validated['position'] = $this->currentPosition((int) $validated['employee_id']);

            $rows = $this->oneAtATime(function () use ($validated) {
                $this->ensureControlNoFree($validated['control_no']);
                $this->ensureNoOverlaps($validated);
                $this->ensureWithinYearlyLimits($validated);

                return DB::transaction(fn () => collect($validated['entries'])
                    ->map(fn (array $entry) => Leave::create($this->rowValues($validated, $entry))));
            });

            $leave = $rows->first();
            Notifier::formFiled('Leave', 'leaves.index', $leave->control_no, [$leave->employee_id], (string) $leave->date_of_filing, 'fa-plane-departure');

            return response()->json([
                'message' => 'Leave created successfully',
                'data' => $rows->first()->load('employee'),
            ], 201);
        } catch (ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 422);
        } catch (LockTimeoutException) {
            return response()->json(['error' => self::BUSY_MESSAGE], 503);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the application the leave belongs to: entries with an id are updated, new ones added, and the
     * application's other rows removed.
     */
    public function update(Request $request, Leave $leave): JsonResponse
    {
        try {
            if (!$this->mayHandle($request->user(), $leave->employee_id)) {
                return response()->json(['error' => 'You can only edit your own leaves.'], 403);
            }
            $validated = $this->validated($request);
            $this->ensureMayFileFor($request->user(), (int) $validated['employee_id']);
            $this->ensureCompleteEntries($validated);
            // The position stays as filed, unless the leave is moved to another employee
            $validated['position'] = (int) $validated['employee_id'] === $leave->employee_id && $leave->position
                ? $leave->position
                : $this->currentPosition((int) $validated['employee_id']);

            $this->oneAtATime(function () use ($validated, $leave) {
                $current = $this->application($leave);
                if ($validated['control_no'] !== $leave->control_no) {
                    $this->ensureControlNoFree($validated['control_no']);
                }
                $this->ensureNoOverlaps($validated, $current->pluck('id')->all());
                $this->ensureWithinYearlyLimits($validated, $current->pluck('id')->all());

                DB::transaction(function () use ($validated, $current) {
                    $kept = [];
                    foreach ($validated['entries'] as $entry) {
                        $row = isset($entry['id']) ? $current->firstWhere('id', (int) $entry['id']) : null;
                        if ($row) {
                            $row->update($this->rowValues($validated, $entry));
                            $kept[] = $row->id;
                        } else {
                            $kept[] = Leave::create($this->rowValues($validated, $entry))->id;
                        }
                    }
                    // A leave type taken out of the application is removed outright (not sent to the Trash)
                    $current->whereNotIn('id', $kept)->each->forceDelete();
                });
            });

            return response()->json([
                'message' => 'Leave updated successfully',
                'data' => Leave::with('employee')->where('control_no', $validated['control_no'])->orderBy('id')->first(),
            ]);
        } catch (ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 422);
        } catch (LockTimeoutException) {
            return response()->json(['error' => self::BUSY_MESSAGE], 503);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Move the whole application (every leave type in it) to the Trash.
     */
    public function destroy(Request $request, Leave $leave): JsonResponse
    {
        try {
            if (!$this->mayHandle($request->user(), $leave->employee_id)) {
                return response()->json(['error' => 'You can only delete your own leaves.'], 403);
            }
            $controlNo = $leave->control_no;
            DB::transaction(fn () => $this->application($leave)->each->delete());

            return response()->json([
                'message' => "Leave {$controlNo} deleted successfully",
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * The employee's current monthly salary (from HRIS), to fill "5. SALARY" on a new leave.
     */
    public function employeeSalary(Request $request, \App\Models\Employee $employee): JsonResponse
    {
        if (!$this->mayHandle($request->user(), $employee->id)) {
            return response()->json(['error' => 'You can only see your own salary.'], 403);
        }

        return response()->json(['salary' => $employee->monthly_salary]);
    }

    /**
     * Control numbers in use (live and trashed), so a user who sees only their own leaves still gets the next free
     * number. Numbers only, no personal data.
     */
    public function controlNumbers(): JsonResponse
    {
        return response()->json(Leave::withTrashed()->distinct()->pluck('control_no')->filter()->values());
    }

    /** Sees every employee's leaves ("leaves.view_all"); the HR summary shows others only their own leaves */
    private function viewsAll(?User $user): bool
    {
        return $user && RoleService::hasPermission($user, 'leaves.view_all');
    }

    private function ownEmployeeId(?User $user): ?int
    {
        return $user?->employee_id ? (int) $user->employee_id : null;
    }

    /** May see / change this employee's leaves: everyone's with "view all", else only their own */
    private function mayHandle(?User $user, ?int $employeeId): bool
    {
        return $this->viewsAll($user) || ($employeeId && $employeeId === $this->ownEmployeeId($user));
    }

    private function ensureMayFileFor(?User $user, int $employeeId): void
    {
        if (!$this->mayHandle($user, $employeeId)) {
            throw ValidationException::withMessages(['employee_id' => $this->ownEmployeeId($user)
                ? 'You can only file leaves for yourself.'
                : 'Your account is not linked to an employee yet; ask an administrator to link it (Users).']);
        }
    }

    private const BUSY_MESSAGE = 'Another leave is being saved. Please try again in a moment.';

    /**
     * Checks and saves one leave at a time. The control number, overlapping days and yearly limits are checked
     * against what is saved, so two people saving at once could otherwise both pass and, with the same control
     * number, merge into one application (its rows can't have a unique index: they share the number).
     */
    private function oneAtATime(callable $checkAndSave): mixed
    {
        return Cache::lock(self::FILING_LOCK, 30)->block(10, $checkAndSave);
    }

    private function currentPosition(int $employeeId): ?string
    {
        return Leave::positionOf(Employee::withTrashed()->find($employeeId));
    }

    /** The leave's application: every live row with its control number */
    private function application(Leave $leave): Collection
    {
        return Leave::where('control_no', $leave->control_no)->orderBy('id')->get();
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'control_no' => 'required|string|max:255',
            'employee_id' => 'required|integer|exists:employees,id',
            'date_of_filing' => 'required|date',
            'salary' => 'nullable|numeric|min:0|max:9999999',
            'entries' => 'required|array|min:1',
            'entries.*.id' => 'nullable|integer',
            'entries.*.type_of_leave' => 'required|string|distinct',
            'entries.*.number_of_working_days_applied_for' => 'required|numeric|min:0.5',
            'entries.*.is_half_day' => 'nullable|boolean',
            'entries.*.half_day_period' => 'nullable|string|in:AM,PM',
            'entries.*.inclusive_dates' => 'required|array|min:1',
            'entries.*.off_days' => 'nullable|array',
            'entries.*.within_philippines' => 'nullable|boolean',
            'entries.*.purpose' => 'nullable|string|max:500',
            'entries.*.in_hospital' => 'nullable|boolean',
            'entries.*.illness' => 'nullable|string|max:500',
            'entries.*.completion_type' => 'nullable|string',
            'entries.*.other_type' => 'nullable|string',
            'recommendation' => 'nullable|in:approval,disapproval',
            'disapproval_reason' => 'nullable|required_if:recommendation,disapproval|string|max:500',
        ] + $this->signatoryRules(), [
            'disapproval_reason.required_if' => 'Enter the reason for disapproval.',
            'entries.required' => 'Add at least one leave type.',
            'entries.*.type_of_leave.distinct' => 'Each leave type can only be added once per application.',
            'entries.*.inclusive_dates.required' => 'Each leave type needs its inclusive dates.',
        ]);
    }

    /**
     * Each leave type is complete: a half day says AM or PM, "Others" says which (monetization / terminal leave),
     * and a date range doesn't end before it starts.
     */
    private function ensureCompleteEntries(array $validated): void
    {
        foreach ($validated['entries'] as $index => $entry) {
            $type = $entry['type_of_leave'];
            if (!empty($entry['is_half_day']) && empty($entry['half_day_period'])) {
                throw ValidationException::withMessages(["entries.{$index}.half_day_period" => "{$type}: choose AM or PM for the half day."]);
            }
            if ($type === 'Others' && empty($entry['other_type'])) {
                throw ValidationException::withMessages(["entries.{$index}.other_type" => 'Others: choose Monetization of Leave Credits or Terminal Leave.']);
            }
            foreach ($entry['inclusive_dates'] as $dates) {
                $parts = array_map('trim', explode(' - ', (string) $dates));
                if (count($parts) === 2 && strcmp($parts[1], $parts[0]) < 0) {
                    throw ValidationException::withMessages(["entries.{$index}.inclusive_dates" => "{$type}: the date range {$dates} ends before it starts."]);
                }
            }
        }
    }

    /**
     * No day filed twice: not by two leave types of this application, nor by another leave of the employee
     * (disapproved ones aside). Half days on different halves (AM and PM) of the same day are fine.
     */
    private function ensureNoOverlaps(array $validated, array $excludeIds = []): void
    {
        $taken = Leave::daysOnLeave((int) $validated['employee_id'], $excludeIds);
        $label = fn (string $date) => Carbon::parse($date)->format('F j, Y');
        foreach ($validated['entries'] as $index => $entry) {
            $type = $entry['type_of_leave'];
            $half = !empty($entry['is_half_day']) ? ($entry['half_day_period'] ?? null) : null;
            foreach (Leave::workingDates($entry['inclusive_dates'], $entry['off_days'] ?? null) as $date) {
                foreach ($taken[$date] ?? [] as [$controlNo, $otherType, $otherHalf]) {
                    if (Leave::halvesClash($half, $otherHalf)) {
                        $where = $controlNo === $validated['control_no'] ? "{$otherType} in this application" : "{$otherType} ({$controlNo})";
                        throw ValidationException::withMessages(["entries.{$index}.inclusive_dates" => "{$type}: already on leave on {$label($date)}, filed as {$where}."]);
                    }
                }
                $taken[$date][] = [$validated['control_no'], $type, $half];
            }
        }
    }

    /** A control number belongs to one application; trashed applications keep theirs reserved */
    private function ensureControlNoFree(string $controlNo): void
    {
        if (Leave::withTrashed()->where('control_no', $controlNo)->exists()) {
            throw ValidationException::withMessages(['control_no' => "Control number {$controlNo} is already used."]);
        }
    }

    /**
     * Yearly limits (Mandatory/Forced, Special Privilege, Wellness), by the year of the inclusive dates (a leave filed
     * now for next year uses next year's days): what the employee already used that year (minus this application's
     * own rows on update) plus what this application asks for in it.
     */
    private function ensureWithinYearlyLimits(array $validated, array $excludeIds = []): void
    {
        $format = fn (float $days) => rtrim(rtrim(number_format($days, 1), '0'), '.');

        foreach ($validated['entries'] as $entry) {
            $type = $entry['type_of_leave'];
            $limit = Leave::YEARLY_LIMITS[$type] ?? null;
            if ($limit === null) continue;

            $byYear = Leave::daysByYear((bool) ($entry['is_half_day'] ?? false), $entry['number_of_working_days_applied_for'],
                $entry['inclusive_dates'] ?? [], $entry['off_days'] ?? null, $validated['date_of_filing']);
            foreach ($byYear as $year => $requested) {
                $used = Leave::usedDays((int) $validated['employee_id'], $type, $year, $excludeIds);
                if ($used + $requested <= $limit + 0.001) continue;

                $remaining = max(0, $limit - $used);
                throw ValidationException::withMessages(['type_of_leave' => $remaining <= 0
                    ? "{$type} is already exhausted for {$year}: all {$limit} days have been used."
                    : "{$type} exceeds the yearly limit for {$year}: only {$format($remaining)} of {$limit} days remaining, but {$format($requested)} requested."]);
            }
        }
    }

    /** Row values: the application's shared fields plus one leave type's details (only those that apply to it) */
    private function rowValues(array $validated, array $entry): array
    {
        $type = $entry['type_of_leave'];
        $location = in_array($type, ['Vacation Leave', 'Special Privilege Leave', 'Wellness Leave'], true);
        $halfDay = (bool) ($entry['is_half_day'] ?? false);

        return [
            'control_no' => $validated['control_no'],
            'employee_id' => $validated['employee_id'],
            'date_of_filing' => $validated['date_of_filing'],
            'salary' => $validated['salary'] ?? null,
            'position' => $validated['position'] ?? null,
            'type_of_leave' => $type,
            'number_of_working_days_applied_for' => $entry['number_of_working_days_applied_for'],
            'is_half_day' => $halfDay,
            'half_day_period' => $halfDay ? ($entry['half_day_period'] ?? null) : null,
            'inclusive_dates' => $entry['inclusive_dates'],
            'off_days' => ($entry['off_days'] ?? null) ?: null,
            'within_philippines' => $location ? ($entry['within_philippines'] ?? null) : null,
            'purpose' => $location ? ($entry['purpose'] ?? null) : null,
            'in_hospital' => $type === 'Sick Leave' ? ($entry['in_hospital'] ?? null) : null,
            'illness' => in_array($type, ['Sick Leave', 'Special Leave Benefits for Women'], true) ? ($entry['illness'] ?? null) : null,
            'completion_type' => $type === 'Study Leave' ? ($entry['completion_type'] ?? null) : null,
            'other_type' => $type === 'Others' ? ($entry['other_type'] ?? null) : null,
            'recommendation' => $validated['recommendation'] ?? null,
            'disapproval_reason' => ($validated['recommendation'] ?? null) === 'disapproval' ? ($validated['disapproval_reason'] ?? null) : null,
        ] + $this->signatoryValues($validated);
    }

    private function signatoryFields(): array
    {
        return collect(array_keys(Leave::SIGNATORIES))->flatMap(fn ($s) => ["{$s}_employee_id", "{$s}_title"])->all();
    }

    /** 7.A / 7.B / authorized official: an employee and one of the officer's titles (officer, OIC or Acting) */
    private function signatoryRules(): array
    {
        $rules = [];
        foreach (array_keys(Leave::SIGNATORIES) as $signatory) {
            $rules["{$signatory}_employee_id"] = 'nullable|integer|exists:employees,id';
            $rules["{$signatory}_title"] = ['nullable', 'string', Rule::in(Leave::signatoryTitles($signatory))];
        }

        return $rules;
    }

    private function signatoryValues(array $validated): array
    {
        $values = [];
        foreach (array_keys(Leave::SIGNATORIES) as $signatory) {
            $values["{$signatory}_employee_id"] = $validated["{$signatory}_employee_id"] ?? null;
            $values["{$signatory}_title"] = $validated["{$signatory}_title"] ?? null;
        }

        return $values;
    }
}
