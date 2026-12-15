<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DocumentFinalizeTest extends TestCase
{
    use RefreshDatabase;

    private function pendingDocument(string $type, User $holder): Document
    {
        static $sequence = 0;
        $sequence++;

        return Document::create([
            'tracking_no' => sprintf('PBO-2026-12-%04d', $sequence),
            'date' => '2026-12-15',
            'document_type' => $type,
            'particulars' => 'Test document',
            'source' => 'Test office',
            'status' => 'pending',
            'user_id' => $holder->id,
        ]);
    }

    public function test_receiving_reviewer_and_supervisor_can_end_a_budget_proposal(): void
    {
        foreach (['Receiving', 'Reviewer', 'Supervisor'] as $role) {
            $user = $this->makeUser($role);
            $document = $this->pendingDocument('Budget Proposals', $user);

            $this->actingAs($user)->postJson("/api/documents/{$document->id}/finalize", ['remarks' => 'Done'])->assertOk();
            $this->assertSame('finalized', $document->fresh()->status, "{$role} ends a Budget Proposal");
        }
    }

    public function test_a_reviewer_still_cannot_end_other_document_types(): void
    {
        $reviewer = $this->makeUser('Reviewer');
        $document = $this->pendingDocument('Annual Budget', $reviewer);

        $this->actingAs($reviewer)->postJson("/api/documents/{$document->id}/finalize", ['remarks' => 'Done'])->assertForbidden();
        $this->assertSame('pending', $document->fresh()->status);
    }

    public function test_an_administrative_user_cannot_end_someone_elses_budget_proposal(): void
    {
        $creator = $this->makeUser('Administrative');
        $other = $this->makeUser('Administrative');
        $document = $this->created('Budget Proposals', $creator);

        $this->actingAs($other)->postJson("/api/documents/{$document->id}/finalize", ['remarks' => 'Done'])->assertForbidden();
        $this->assertSame('pending', $document->fresh()->status);
    }

    public function test_whoever_created_a_budget_proposal_can_end_it(): void
    {
        $creator = $this->makeUser('Administrative');
        $holder = $this->makeUser('Administrative');
        $document = $this->created('Budget Proposals', $creator);
        // Since forwarded and received by someone else: the creator can still end it
        $document->update(['user_id' => $holder->id]);
        $document->transactions()->create(['user_id' => $holder->id, 'action' => 'Received document from ' . $creator->name]);

        $this->actingAs($creator)->postJson("/api/documents/{$document->id}/finalize", ['remarks' => 'Done'])->assertOk();
        $this->assertSame('finalized', $document->fresh()->status);
    }

    public function test_the_creator_of_another_document_type_cannot_end_it(): void
    {
        $creator = $this->makeUser('Administrative');
        $document = $this->created('Annual Budget', $creator);

        $this->actingAs($creator)->postJson("/api/documents/{$document->id}/finalize", ['remarks' => 'Done'])->assertForbidden();
    }

    public function test_a_budget_proposal_can_be_ended_while_still_created_but_other_types_cannot(): void
    {
        $receiving = $this->makeUser('Receiving');

        $proposal = $this->created('Budget Proposals', $receiving);
        $proposal->update(['status' => 'created']);
        $this->actingAs($receiving)->postJson("/api/documents/{$proposal->id}/finalize", ['remarks' => 'Done'])->assertOk();
        $this->assertSame('finalized', $proposal->fresh()->status);

        $budget = $this->created('Annual Budget', $receiving);
        $budget->update(['status' => 'created']);
        $this->actingAs($receiving)->postJson("/api/documents/{$budget->id}/finalize", ['remarks' => 'Done'])->assertStatus(400);
        $this->assertSame('created', $budget->fresh()->status);
    }

    /** A pending document with its "Created / Received" transaction by the creator */
    private function created(string $type, User $creator): Document
    {
        $document = $this->pendingDocument($type, $creator);
        $document->transactions()->create(['user_id' => $creator->id, 'action' => 'Created / Received document ' . $document->particulars]);

        return $document;
    }
}
