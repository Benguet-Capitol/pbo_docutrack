<?php

use App\Services\RoleService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * "documents.finalize_budget_proposals": end the transaction of a Budget Proposal, for Receiving, Reviewer and Supervisor
 * (and Administrator; Developer has every permission). "documents.finalize" still ends any document type.
 */
return new class extends Migration
{
    private const KEY = 'documents.finalize_budget_proposals';
    private const ROLES = ['Receiving', 'Reviewer', 'Supervisor', 'Administrator'];

    public function up(): void
    {
        if (!DB::table('permissions')->where('key', self::KEY)->exists()) {
            // Listed right after "End document transactions"
            $after = (int) (DB::table('permissions')->where('key', 'documents.finalize')->value('sort_order') ?? DB::table('permissions')->max('sort_order'));
            DB::table('permissions')->where('sort_order', '>', $after)->increment('sort_order');
            DB::table('permissions')->insert([
                'key' => self::KEY,
                'label' => 'End Budget Proposal transactions',
                'group' => 'Documents',
                'sort_order' => $after + 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $permission = DB::table('permissions')->where('key', self::KEY)->value('id');
        DB::table('permission_role')->insertOrIgnore(
            DB::table('roles')->whereIn('name', self::ROLES)->pluck('id')
                ->map(fn ($role) => ['role_id' => $role, 'permission_id' => $permission])->all()
        );

        RoleService::clearCache();
    }

    public function down(): void
    {
        $permission = DB::table('permissions')->where('key', self::KEY)->first();
        if ($permission) {
            DB::table('permission_role')->where('permission_id', $permission->id)->delete();
            DB::table('permissions')->where('id', $permission->id)->delete();
            DB::table('permissions')->where('sort_order', '>', $permission->sort_order)->decrement('sort_order');
        }

        RoleService::clearCache();
    }
};
