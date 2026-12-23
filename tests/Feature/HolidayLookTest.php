<?php

namespace Tests\Feature;

use App\Support\Season;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

/**
 * The holiday season look (as on pbo-registryV2): on only inside its dates (a window crossing the new year), and off for a user who turned it off.
 */
class HolidayLookTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_the_window_crosses_the_new_year_and_users_may_turn_it_off(): void
    {
        $this->assertTrue(Season::inWindow(Carbon::parse('2026-12-01')));
        $this->assertTrue(Season::inWindow(Carbon::parse('2027-01-06')));
        $this->assertFalse(Season::inWindow(Carbon::parse('2027-01-07')));
        $this->assertFalse(Season::inWindow(Carbon::parse('2026-11-30')));

        Carbon::setTestNow('2026-12-24 10:00:00');
        $user = $this->makeUser('Administrative');
        $this->assertSame(['active' => true, 'new_year' => 2027, 'ends' => '01-06'], Season::forPage($user));

        $this->actingAs($user)->patch(route('profile.holiday_look'), ['on' => false])->assertRedirect();
        $this->assertFalse(Season::forPage($user->fresh())['active']);
        $this->actingAs($user->fresh())->get('/dashboard')->assertInertia(fn ($page) => $page->where('season.active', false));

        $this->actingAs($user)->patch(route('profile.holiday_look'), ['on' => true])->assertRedirect();
        $this->assertTrue(Season::forPage($user->fresh())['active']);

        // The sign-in page has it too
        auth()->logout();
        $this->get(route('login'))->assertInertia(fn ($page) => $page->where('season.active', true)->where('season.new_year', 2027));

        Carbon::setTestNow('2027-02-01');
        $this->assertNull(Season::forPage($user->fresh()));
    }

    public function test_it_can_be_switched_off_for_everyone(): void
    {
        config(['season.enabled' => false]);
        $this->assertFalse(Season::inWindow(Carbon::parse('2026-12-25')));
    }
}
