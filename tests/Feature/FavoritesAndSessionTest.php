<?php

namespace Tests\Feature;

use App\Services\Favorites;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Favorites (the star in the top bar) and "Stay signed in".
 */
class FavoritesAndSessionTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_user_stars_renames_and_removes_a_page(): void
    {
        $user = $this->makeUser('Administrator');

        $list = $this->actingAs($user)->postJson('/favorites', ['kind' => 'page', 'url' => '/leaves?search=L-2026', 'label' => 'Leaves'])
            ->assertOk()->json('favorites');
        $this->assertCount(1, $list);
        $this->assertSame(['page', 'Leaves', '/leaves?search=L-2026', 'Page, with its search'], [$list[0]['kind'], $list[0]['title'], $list[0]['url'], $list[0]['subtitle']]);

        // Starring it twice keeps one
        $this->actingAs($user)->postJson('/favorites', ['kind' => 'page', 'url' => '/leaves?search=L-2026', 'label' => 'Leaves'])->assertOk()->assertJsonCount(1, 'favorites');

        $fingerprint = $list[0]['fingerprint'];
        $this->actingAs($user)->patchJson("/favorites/{$fingerprint}", ['label' => 'My leaves'])->assertOk()->assertJsonPath('favorites.0.title', 'My leaves');
        $this->actingAs($user)->deleteJson("/favorites/{$fingerprint}")->assertOk()->assertJsonCount(0, 'favorites');
    }

    public function test_favorites_are_shared_with_every_page_and_are_each_users_own(): void
    {
        $me = $this->makeUser('Administrator');
        $other = $this->makeUser('Administrator');
        $this->actingAs($me)->postJson('/favorites', ['kind' => 'record', 'url' => '/documents?search=2026-12-0001', 'label' => '2026-12-0001 · Budget', 'icon' => 'fa-file-alt'])->assertOk();
        $fingerprint = Favorites::forUser($me)[0]['fingerprint'];

        $this->actingAs($me)->get('/dashboard')->assertInertia(fn ($page) => $page->has('favorites', 1)->where('favorites.0.icon', 'fa-file-alt')->where('auth.session_lifetime', (int) config('session.lifetime')));

        // Another user can neither see nor change it
        $this->assertSame([], Favorites::forUser($other));
        $this->actingAs($other)->deleteJson("/favorites/{$fingerprint}")->assertOk();
        $this->actingAs($other)->patchJson("/favorites/{$fingerprint}", ['label' => 'Mine now'])->assertOk();
        $this->assertSame('2026-12-0001 · Budget', Favorites::forUser($me)[0]['title']);
    }

    public function test_only_pages_of_this_system_that_the_user_can_open(): void
    {
        $role = $this->makeRole('Leaves Only', ['leaves.view']);
        $user = $this->makeUser('Leaves Only');

        foreach (['https://evil.example/leaves', '//evil.example/leaves', 'javascript:alert(1)'] as $url) {
            $this->actingAs($user)->postJson('/favorites', ['kind' => 'page', 'url' => $url, 'label' => 'x'])->assertUnprocessable();
        }
        $this->actingAs($user)->postJson('/favorites', ['kind' => 'page', 'url' => '/users', 'label' => 'Users'])->assertUnprocessable();
        $this->actingAs($user)->postJson('/favorites', ['kind' => 'page', 'url' => '/leaves', 'label' => 'Leaves', 'icon' => 'x" onload="y'])->assertUnprocessable();
        $this->actingAs($user)->postJson('/favorites', ['kind' => 'page', 'url' => '/leaves', 'label' => 'Leaves'])->assertOk();

        // Access taken away: left out of the list (kept, in case it comes back)
        $role->permissions()->sync(\App\Models\Permission::where('key', 'documents.view')->pluck('id'));
        \App\Services\RoleService::clearCache();
        $this->assertSame([], Favorites::forUser($user->fresh()));
        $this->assertDatabaseCount('favorites', 1);
    }

    public function test_favorites_keep_at_most_twenty_five(): void
    {
        $user = $this->makeUser('Administrator');
        for ($i = 1; $i <= Favorites::KEEP; $i++) {
            $this->assertTrue(Favorites::add($user, 'page', "/leaves?search={$i}", "Leaves {$i}"));
        }

        $this->actingAs($user)->postJson('/favorites', ['kind' => 'page', 'url' => '/leaves?search=26', 'label' => 'One more'])
            ->assertUnprocessable()->assertJsonPath('message', 'Favorites is full (25). Remove one before adding another.');
    }

    public function test_stay_signed_in_keeps_the_session_and_needs_one(): void
    {
        $this->actingAs($this->makeUser('Administrative'))->getJson('/session/keep-alive')->assertNoContent();
        auth()->logout();
        $this->getJson('/session/keep-alive')->assertUnauthorized();
    }
}
