<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The bell now lists the documents waiting on a user itself ("Waiting on you"), so the notices that repeated them are
 * no longer sent: "forwarded to you" and the daily "due within a day / overdue" reminders. This clears those already
 * sent, so they don't linger as unread. (Notices of a document forwarded to an office stay.)
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('notifications')->get(['id', 'data'])->each(function ($row) {
            $data = json_decode((string) $row->data, true) ?: [];
            $kind = $data['kind'] ?? null;
            if ($kind === 'document_deadline' || ($kind === 'document_forwarded' && ($data['icon'] ?? null) === 'fa-share')) {
                DB::table('notifications')->where('id', $row->id)->delete();
            }
        });
    }

    public function down(): void
    {
        // The removed notices are not restored
    }
};
