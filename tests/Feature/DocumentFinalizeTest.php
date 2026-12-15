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

    public function test_an_administrative_user_cannot_end_a_budget_proposal(): void
    {
        $user = $this->makeUser('Administrative');
        $document = $this->pendingDocument('Budget Proposals', $user);

        $this->actingAs($user)->postJson("/api/documents/{$document->id}/finalize", ['remarks' => 'Done'])->assertForbidden();
    }
}
