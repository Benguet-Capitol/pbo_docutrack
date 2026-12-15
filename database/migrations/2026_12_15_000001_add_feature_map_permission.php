<?php

use App\Services\RoleService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * "feature_map.view": System → Feature Map (what each module does, its process, rules and who can do what), for every role.
 * Its Roles & Permissions figures still show only to those who manage roles.
 */
return new class extends Migration
{
    private const KEY = 'feature_map.view';

    public function up(): void
    {
        if (!DB::table('permissions')->where('key', self::KEY)->exists()) {
            DB::table('permissions')->insert([
                'key' => self::KEY,
                'label' => 'Open the Feature Map',
                'group' => 'Administration',
                'sort_order' => (int) DB::table('permissions')->max('sort_order') + 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $permission = DB::table('permissions')->where('key', self::KEY)->value('id');
        DB::table('permission_role')->insertOrIgnore(
            DB::table('roles')->pluck('id')->map(fn ($role) => ['role_id' => $role, 'permission_id' => $permission])->all()
        );

        RoleService::clearCache();
    }

    public function down(): void
    {
        $permission = DB::table('permissions')->where('key', self::KEY)->value('id');
        if ($permission) {
            DB::table('permission_role')->where('permission_id', $permission)->delete();
            DB::table('permissions')->where('id', $permission)->delete();
        }

        RoleService::clearCache();
    }
};
