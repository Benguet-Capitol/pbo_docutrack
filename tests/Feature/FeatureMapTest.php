<?php

namespace Tests\Feature;

use App\Http\Controllers\FeatureMapController;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FeatureMapTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_role_opens_the_overview_but_only_role_managers_see_the_roles_figure(): void
    {
        $this->actingAs($this->makeUser('Administrative'))->get('/feature-map')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('FeatureMap/Index')->where('access', null)->has('counts.documents'));

        $this->actingAs($this->makeUser('Administrator'))->get('/feature-map')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('access.roles')->where('access.modules.documents.Administrator', true));
    }

    public function test_every_module_has_its_page_with_live_permission_ticks(): void
    {
        $admin = $this->makeUser('Administrator');

        foreach (array_keys(FeatureMapController::MODULES) as $module) {
            $this->actingAs($admin)->get("/feature-map/{$module}")->assertOk()
                ->assertInertia(fn (Assert $page) => $page->component('FeatureMap/Module')->where('module', $module));
        }

        $this->actingAs($admin)->get('/feature-map/documents')
            ->assertInertia(fn (Assert $page) => $page->where('permissions.rows.0.key', 'documents.view')->where('permissions.rows.0.roles.Administrator', true));
    }

    public function test_a_user_sees_only_the_feature_maps_of_modules_they_can_open(): void
    {
        $this->makeRole('Document Clerk', ['feature_map.view', 'documents.view', 'documents.create']);
        $clerk = $this->makeUser('Document Clerk');

        $this->actingAs($clerk)->get('/feature-map')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('visible', ['documents', 'dashboard', 'profile'])->missing('counts.pass-slips'));

        $this->actingAs($clerk)->get('/feature-map/documents')->assertOk();
        $this->actingAs($clerk)->get('/feature-map/dashboard')->assertOk();
        $this->actingAs($clerk)->get('/feature-map/pass-slips')->assertForbidden();
        $this->actingAs($clerk)->get('/feature-map/users')->assertForbidden();
    }

    public function test_without_the_feature_map_permission_nothing_opens(): void
    {
        $this->makeRole('No Map', ['documents.view']);

        $this->actingAs($this->makeUser('No Map'))->get('/feature-map')->assertForbidden();
    }

    public function test_an_unknown_module_is_not_found(): void
    {
        $this->actingAs($this->makeUser('Administrator'))->get('/feature-map/nothing-here')->assertNotFound();
    }

    public function test_every_module_page_has_its_guide_and_feature_map_buttons(): void
    {
        $guides = file_get_contents(resource_path('js/Guides/index.ts'));
        $pages = collect(\Illuminate\Support\Facades\File::allFiles(resource_path('js/Pages')))->map(fn ($f) => $f->getContents())->implode("\n");

        // Search has no page of its own (it is the top-bar search)
        foreach (array_diff(array_keys(FeatureMapController::MODULES), ['search']) as $module) {
            $this->assertMatchesRegularExpression("/^    '?{$module}'?: /m", $guides, "No guide for {$module}");
            $this->assertStringContainsString("<GuideButton page=\"{$module}\" />", $pages, "No guide button for {$module}");
            $this->assertStringContainsString("<FeatureMapLink module=\"{$module}\" />", $pages, "No Feature Map button for {$module}");
        }
    }

    public function test_the_module_keys_match_the_pages_specs(): void
    {
        preg_match_all("/^        key: '([a-z-]+)',/m", file_get_contents(resource_path('js/Pages/FeatureMap/featureMapSpecs.ts')), $keys);

        $this->assertEqualsCanonicalizing(array_keys(FeatureMapController::MODULES), $keys[1]);
    }
}
