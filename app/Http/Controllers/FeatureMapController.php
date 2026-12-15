<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\CertificateOfAppearance;
use App\Models\Document;
use App\Models\Employee;
use App\Models\Leave;
use App\Models\Municipality;
use App\Models\NoticeOfMeeting;
use App\Models\Office;
use App\Models\PassSlip;
use App\Models\Permission;
use App\Models\Record;
use App\Models\Role;
use App\Models\Tardiness;
use App\Models\TimeSlip;
use App\Models\TravelOrder;
use App\Models\User;
use App\Services\RoleService;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The Feature Map: what each module does, its process, rules and outputs (written in Pages/FeatureMap/featureMapSpecs.ts),
 * with the live parts read here so they can't drift: each module's record count and, for those who manage roles, every
 * role's ticks on the module's permissions (as the Roles & Permissions page has them).
 */
class FeatureMapController extends Controller
{
    /**
     * Module key (as in featureMapSpecs.ts) => its permission groups or keys (Roles & Permissions), and the model counted.
     * Keys with a dot are single permissions; others are whole permission groups.
     */
    public const MODULES = [
        'documents' => ['opens' => 'documents.view', 'permissions' => ['Documents'], 'count' => Document::class],
        'records' => ['opens' => 'records.view', 'permissions' => ['Records'], 'count' => Record::class],
        'locator-chart' => ['opens' => 'locator_chart.view', 'permissions' => ['Locator Chart'], 'count' => NoticeOfMeeting::class],
        'leaves' => ['opens' => 'leaves.view', 'permissions' => ['Leaves'], 'count' => Leave::class],
        'travel-orders' => ['opens' => 'travel_orders.view', 'permissions' => ['Travel Orders'], 'count' => TravelOrder::class],
        'pass-slips' => ['opens' => 'pass_slips.view', 'permissions' => ['Pass Slips'], 'count' => PassSlip::class],
        'time-slips' => ['opens' => 'time_slips.view', 'permissions' => ['Time Slips'], 'count' => TimeSlip::class],
        'tardiness' => ['opens' => 'tardiness.view', 'permissions' => ['Tardiness / Undertime'], 'count' => Tardiness::class],
        'certificates-of-appearance' => ['opens' => 'certificate_of_appearances.view', 'permissions' => ['Certificates of Appearance'], 'count' => CertificateOfAppearance::class],
        'dashboard' => ['opens' => null, 'permissions' => ['Dashboard'], 'count' => null],
        'profile' => ['opens' => null, 'permissions' => [], 'count' => null],
        'employees' => ['opens' => 'employees.view', 'permissions' => ['Employees'], 'count' => Employee::class],
        'offices' => ['opens' => 'offices.view', 'permissions' => ['Offices'], 'count' => Office::class],
        'municipalities' => ['opens' => 'municipalities.view', 'permissions' => ['Municipalities'], 'count' => Municipality::class],
        'users' => ['opens' => 'users.manage', 'permissions' => ['users.manage'], 'count' => User::class],
        'roles-permissions' => ['opens' => 'roles.manage', 'permissions' => ['roles.manage'], 'count' => Role::class],
        'activity-logs' => ['opens' => 'activity_logs.view', 'permissions' => ['activity_logs.view'], 'count' => ActivityLog::class],
        'connections' => ['opens' => 'connections.view', 'permissions' => ['connections.view'], 'count' => null],
        'trash' => ['opens' => 'trash.manage', 'permissions' => ['trash.manage'], 'count' => null],
        'search' => ['opens' => 'global_search.use', 'permissions' => ['global_search.use'], 'count' => null],
    ];

    public function index(): Response
    {
        $visible = self::visible();

        return Inertia::render('FeatureMap/Index', [
            'visible' => $visible,
            'counts' => collect(self::MODULES)->only($visible)->map(fn ($module) => self::count($module['count']))->all(),
            // Fig. 4, which role opens which module: only for those who manage roles; null hides it
            'access' => self::canSeeRoles() ? self::access() : null,
        ]);
    }

    public function show(string $module): Response
    {
        abort_unless(array_key_exists($module, self::MODULES), 404);
        // A module's Feature Map only for those who can open the module itself
        abort_unless(in_array($module, self::visible(), true), 403);

        return Inertia::render('FeatureMap/Module', [
            'visible' => self::visible(),
            'module' => $module,
            'count' => self::count(self::MODULES[$module]['count']),
            // The module's Roles & Permissions figure: only for those who manage roles; null hides it
            'permissions' => self::canSeeRoles() ? self::permissions(self::MODULES[$module]['permissions']) : null,
        ]);
    }

    /** The modules the user can open (Dashboard and Profile: everyone), so the Feature Map shows only those */
    public static function visible(): array
    {
        $user = auth()->user();

        return array_keys(array_filter(self::MODULES, fn ($module) => $module['opens'] === null || RoleService::hasPermission($user, $module['opens'])));
    }

    private static function canSeeRoles(): bool
    {
        return RoleService::hasPermission(auth()->user(), 'roles.manage');
    }

    private static function count(?string $model): ?int
    {
        return $model && Schema::hasTable((new $model)->getTable()) ? $model::count() : null;
    }

    /** The roles in order, with every permission key each one holds (a system role holds them all) */
    private static function roles(): array
    {
        $map = RoleService::rolePermissionMap();

        return Role::orderBy('id')->get(['name', 'is_system'])
            ->map(fn (Role $role) => ['name' => $role->name, 'system' => (bool) $role->is_system, 'keys' => $map[$role->name] ?? []])
            ->all();
    }

    /** The module's permissions, each with the roles that hold it */
    private static function permissions(array $groupsOrKeys): array
    {
        $roles = self::roles();
        $permissions = Permission::orderBy('sort_order')->get(['key', 'label', 'group'])
            ->filter(fn (Permission $p) => in_array($p->group, $groupsOrKeys, true) || in_array($p->key, $groupsOrKeys, true));

        return [
            'roles' => array_column($roles, 'name'),
            'rows' => $permissions->map(fn (Permission $p) => [
                'key' => $p->key,
                'label' => $p->label,
                'roles' => collect($roles)->mapWithKeys(fn ($role) => [$role['name'] => in_array($p->key, $role['keys'], true)])->all(),
            ])->values()->all(),
        ];
    }

    /** Overview Fig. 4: per role, the modules it can open (each module's "opens" permission; none: everyone) */
    private static function access(): array
    {
        $roles = self::roles();
        $openWith = collect(self::MODULES)->map(fn ($module) => $module['opens']);

        return [
            'roles' => array_column($roles, 'name'),
            'modules' => $openWith->map(fn ($key) => collect($roles)->mapWithKeys(fn ($role) => [$role['name'] => $key === null || in_array($key, $role['keys'], true)])->all())->all(),
        ];
    }
}
