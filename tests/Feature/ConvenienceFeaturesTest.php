<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Document;
use App\Models\DocumentTransaction;
use App\Models\Office;
use App\Models\User;
use App\Services\Notifier;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;
use ZipArchive;

/**
 * The convenience features: the notifications bell, Excel export and "What's new".
 */
class ConvenienceFeaturesTest extends TestCase
{
    use RefreshDatabase;

    private function document(User $holder, string $status = 'pending', string $type = 'Referral - Simple', ?string $createdAt = null): Document
    {
        static $sequence = 0;
        $sequence++;
        $document = Document::create([
            'tracking_no' => sprintf('2026-12-%04d', $sequence),
            'date' => '2026-12-01',
            'document_type' => $type,
            'particulars' => 'Budget request of the office',
            'source' => 'PEO',
            'status' => $status,
            'user_id' => $holder->id,
        ]);
        DocumentTransaction::create([
            'document_id' => $document->id,
            'user_id' => $holder->id,
            'action' => 'Document Created',
            'created_at' => $createdAt ?? now(),
        ]);

        return $document;
    }

    /** The sheet's XML of a downloaded .xlsx */
    private function sheetOf(string $content): string
    {
        $path = tempnam(sys_get_temp_dir(), 'test');
        file_put_contents($path, $content);
        $zip = new ZipArchive();
        $this->assertTrue($zip->open($path) === true, 'A valid .xlsx (zip)');
        $sheet = $zip->getFromName('xl/worksheets/sheet1.xml');
        $zip->close();
        unlink($path);

        return (string) $sheet;
    }

    // ------------------------------------------------------------------ Notifications

    public function test_forwarding_a_document_to_a_user_notifies_them_but_not_the_forwarder(): void
    {
        $sender = $this->makeUser('Administrator');
        $recipient = $this->makeUser('Reviewer');
        $document = $this->document($sender);

        $this->actingAs($sender)->postJson("/api/documents/{$document->id}/forward", ['forward_to_type' => 'user', 'forward_to_id' => $recipient->id])->assertOk();

        $this->assertSame(1, $recipient->unreadNotifications()->count());
        $this->assertSame(0, $sender->notifications()->count());
        $notice = $recipient->notifications()->first()->data;
        $this->assertSame('document_forwarded', $notice['kind']);
        $this->assertStringContainsString($document->tracking_no, $notice['title']);
        $this->assertStringContainsString('search=' . urlencode($document->tracking_no), $notice['url']);
    }

    public function test_forwarding_to_an_office_notifies_those_who_receive_for_offices(): void
    {
        $sender = $this->makeUser('Administrator');
        $this->makeRole('Office Receiver', ['documents.view', 'documents.receive', 'documents.receive_office']);
        $receiver = $this->makeUser('Office Receiver');
        $other = $this->makeRole('Clerk', ['documents.view']) ? $this->makeUser('Clerk') : null;
        $office = Office::first() ?? $this->pboOffice();
        $document = $this->document($sender);

        $this->actingAs($sender)->postJson("/api/documents/{$document->id}/forward", ['forward_to_type' => 'office', 'forward_to_id' => $office->id])->assertOk();

        $this->assertSame(1, $receiver->notifications()->count());
        $this->assertStringContainsString($office->office_name, $receiver->notifications()->first()->data['title']);
        $this->assertSame(0, $other->notifications()->count());
    }

    public function test_ending_a_document_notifies_its_creator(): void
    {
        $creator = $this->makeUser('Administrative');
        $ender = $this->makeUser('Administrator');
        $document = $this->document($creator);
        $document->update(['user_id' => $ender->id]);

        $this->actingAs($ender)->postJson("/api/documents/{$document->id}/finalize", ['remarks' => 'Done'])->assertOk();

        $this->assertSame('document_ended', $creator->notifications()->first()?->data['kind']);
    }

    public function test_a_form_filed_for_an_employee_notifies_their_user_account(): void
    {
        $admin = $this->makeUser('Administrator');
        $ana = $this->makeEmployee(['name' => 'Ana Cruz']);
        $anaUser = $this->makeUser('Administrative', $ana);

        $this->actingAs($admin)->postJson('/api/pass-slips', [
            'control_no' => 'PS-2026-12-0001',
            'date' => '2026-12-18',
            'inclusive_dates' => ['2026-12-18'],
            'requested_time' => '08:00',
            'purpose' => 'Submit reports',
            'location' => 'Capitol',
            'expected_return_time' => '12:00',
            'vehicle' => 'RP Vehicle',
            'employee_ids' => [$ana->id],
        ])->assertCreated();

        $notice = $anaUser->notifications()->first()?->data;
        $this->assertSame('form_filed', $notice['kind']);
        $this->assertStringContainsString('PS-2026-12-0001', $notice['title']);
        $this->assertSame(0, $admin->notifications()->count(), 'Not told of their own filing');
    }

    public function test_the_holder_of_an_overdue_document_is_reminded_once_a_day(): void
    {
        Carbon::setTestNow('2026-12-18 08:00:00'); // a Friday
        $holder = $this->makeUser('Reviewer');
        $fresh = $this->makeUser('Reviewer');
        // A simple referral has 3 working days: created 10 days ago it is overdue; created now it is not
        $this->document($holder, 'pending', 'Referral - Simple', '2026-12-08 08:00:00');
        $this->document($fresh, 'pending', 'Referral - Simple', '2026-12-18 07:00:00');

        $this->assertSame(1, Notifier::deadlineReminders());
        $this->assertSame(0, Notifier::deadlineReminders(), 'Not twice the same day');
        $this->assertSame('document_deadline', $holder->notifications()->first()->data['kind']);
        $this->assertStringContainsString('overdue', $holder->notifications()->first()->data['title']);
        $this->assertSame(0, $fresh->notifications()->count());

        Carbon::setTestNow('2026-12-21 08:00:00'); // Monday: reminded again
        $this->assertSame(1, Notifier::deadlineReminders());
        Carbon::setTestNow();
    }

    public function test_weekend_hours_do_not_count_against_the_limit(): void
    {
        // Friday 8:00 PM to Monday 8:00 AM: 4 hours of Friday and 8 of Monday
        $this->assertEqualsWithDelta(12.0, Notifier::weekdayHours(Carbon::parse('2026-12-18 20:00'), Carbon::parse('2026-12-21 08:00')), 0.01);
    }

    public function test_users_see_and_mark_only_their_own_notifications(): void
    {
        $sender = $this->makeUser('Administrator');
        $recipient = $this->makeUser('Reviewer');
        $document = $this->document($sender);
        $this->actingAs($sender)->postJson("/api/documents/{$document->id}/forward", ['forward_to_type' => 'user', 'forward_to_id' => $recipient->id]);
        $id = $recipient->notifications()->first()->id;

        $this->actingAs($sender)->getJson('/notifications')->assertOk()->assertJson(['unread' => 0, 'items' => []]);
        $this->actingAs($sender)->postJson("/notifications/{$id}/read")->assertNotFound();

        $this->actingAs($recipient)->getJson('/notifications')->assertOk()->assertJsonPath('unread', 1)->assertJsonPath('items.0.read', false);
        $this->actingAs($recipient)->postJson("/notifications/{$id}/read")->assertOk()->assertJsonPath('unread', 0);
        $this->actingAs($recipient)->postJson('/notifications/read-all')->assertOk();
        $this->assertSame(0, $recipient->unreadNotifications()->count());
    }

    public function test_the_bell_lists_the_documents_waiting_on_the_user_most_urgent_first(): void
    {
        Carbon::setTestNow('2026-12-18 08:00:00');
        $me = $this->makeUser('Reviewer');
        $other = $this->makeUser('Reviewer');
        $fresh = $this->document($me, 'pending', 'Annual Budget', '2026-12-17 08:00:00');
        $overdue = $this->document($me, 'created', 'Referral - Simple', '2026-12-08 08:00:00');
        $forwarded = $this->document($other, 'forwarded', 'Referral - Simple', '2026-12-17 08:00:00');
        DocumentTransaction::create(['document_id' => $forwarded->id, 'user_id' => $other->id, 'forwarded_to_user_id' => $me->id, 'action' => 'Forwarded document to me', 'created_at' => '2026-12-18 07:00:00']);
        $this->document($other, 'pending'); // someone else's: not listed

        $pending = $this->actingAs($me)->getJson('/notifications')->assertOk()->json('pending');

        $this->assertSame([$overdue->tracking_no, $forwarded->tracking_no, $fresh->tracking_no], array_column($pending, 'tracking_no'));
        $this->assertSame(['To forward', 'To receive', 'Pending'], array_column($pending, 'state'));
        $this->assertSame('Overdue', $pending[0]['left']);
        $this->assertTrue($pending[0]['lapsed']);

        // Without Documents access: no My Pending tab
        $this->makeRole('No Documents', ['leaves.view']);
        $this->actingAs($this->makeUser('No Documents'))->getJson('/notifications')->assertOk()->assertJsonPath('pending', null);
        Carbon::setTestNow();
    }

    // ------------------------------------------------------------------ Excel export

    public function test_a_list_exports_to_a_real_excel_file(): void
    {
        $user = $this->makeUser('Administrative');

        $response = $this->actingAs($user)->post('/export/xlsx', [
            'title' => 'Pass Slips',
            'filters' => 'Year 2026',
            'headers' => ['Control No', 'Purpose', 'Days'],
            'rows' => [['PS-2026-12-0001', '=HYPERLINK("x") & <b>', 2], ['PS-2026-12-0002', null, 1.5]],
        ]);

        $response->assertOk();
        $this->assertStringContainsString('Pass Slips ' . now()->format('Y-m-d') . '.xlsx', $response->headers->get('Content-Disposition'));
        $sheet = $this->sheetOf(file_get_contents($response->baseResponse->getFile()->getPathname()));
        $this->assertStringContainsString('PS-2026-12-0001', $sheet);
        $this->assertStringContainsString('=HYPERLINK(&quot;x&quot;) &amp; &lt;b&gt;', $sheet, 'Text stays text, escaped');
        $this->assertStringContainsString('<v>1.5</v>', $sheet, 'Numbers stay numbers');
        $this->assertTrue(ActivityLog::where('action', 'exported')->exists(), 'Logged');
    }

    public function test_the_activity_logs_export_follows_the_filters_and_needs_the_permission(): void
    {
        ActivityLog::create(['action' => 'created', 'module' => 'Leaves', 'description' => 'Created leave L-1', 'ip_address' => '10.0.0.5']);
        ActivityLog::create(['action' => 'created', 'module' => 'Pass Slips', 'description' => 'Created pass slip PS-1']);

        $response = $this->actingAs($this->makeUser('Administrator'))->get('/api/activity-logs/export?module=Leaves')->assertOk();
        $sheet = $this->sheetOf(file_get_contents($response->baseResponse->getFile()->getPathname()));
        $this->assertStringContainsString('Created leave L-1', $sheet);
        $this->assertStringContainsString('10.0.0.5', $sheet);
        $this->assertStringNotContainsString('PS-1', $sheet);

        $this->makeRole('No Logs', ['documents.view']);
        $this->actingAs($this->makeUser('No Logs'))->get('/api/activity-logs/export')->assertForbidden();
    }

    // ------------------------------------------------------------------ What's new

    public function test_whats_new_is_remembered_per_user(): void
    {
        $user = $this->makeUser('Administrative');

        $this->actingAs($user)->postJson('/whats-new/seen', ['release' => '2026-12-18'])->assertOk();
        $this->assertSame('2026-12-18', $user->fresh()->whats_new_seen);
        $this->assertFalse(ActivityLog::where('module', 'Users')->where('action', 'updated')->exists(), 'Not an Activity Log change');

        $this->actingAs($user)->postJson('/whats-new/seen', ['release' => 'not a release'])->assertUnprocessable();
    }

    public function test_the_release_notes_id_is_a_valid_release(): void
    {
        preg_match("/id: '([^']+)'/", file_get_contents(resource_path('js/whatsNew.ts')), $match);
        $this->assertMatchesRegularExpression('/^\d{4}-\d{2}-\d{2}[a-z]?$/', $match[1] ?? '');
    }
}
