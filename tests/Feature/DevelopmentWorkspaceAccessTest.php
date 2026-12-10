<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use App\UserRole;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DevelopmentWorkspaceAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_signed_in_team_members_can_manage_the_workspace_when_local_access_is_enabled(): void
    {
        $this->app->instance('env', 'local');
        config(['app.dev_unrestricted_workspace' => true]);

        $client = Client::factory()->create();
        $member = User::factory()->create(['role' => UserRole::Team]);

        $this->get(route('users.index'))->assertRedirect(route('login'));
        $this->get(route('clients.meta.show', $client))->assertRedirect(route('login'));

        $this->actingAs($member)
            ->get(route('clients.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('clients/index')
                ->where('auth.user.role', 'team')
                ->where('auth.canManageWorkspace', true)
                ->where('canManage', true)
                ->where('clients.data.0.id', $client->id));

        $this->get(route('users.index'))->assertOk();
        $this->get(route('clients.show', ['client' => $client, 'tab' => 'meta']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('clients/show')
                ->where('tab', 'meta')
                ->where('canManage', true)
                ->has('metaManagement'));
        $this->withSession(['_token' => 'workspace-test-token'])
            ->post(route('clients.store'), [
                '_token' => 'workspace-test-token',
                'name' => 'Local development client',
                'is_active' => true,
            ])->assertRedirect(route('clients.index'));

        $this->assertDatabaseHas('clients', ['name' => 'Local development client']);
        $this->assertSame(UserRole::Team, $member->refresh()->role);
    }

    public function test_local_access_can_be_disabled_without_changing_roles(): void
    {
        $this->app->instance('env', 'local');
        config(['app.dev_unrestricted_workspace' => false]);

        $member = User::factory()->create(['role' => UserRole::Team]);
        Client::factory()->create();

        $this->actingAs($member)
            ->get(route('clients.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('auth.canManageWorkspace', false)
                ->where('canManage', false)
                ->has('clients.data', 0));
        $this->get(route('users.index'))->assertForbidden();
    }

    public function test_enabling_the_flag_in_production_does_not_open_management_to_team_members(): void
    {
        $this->app->instance('env', 'production');
        config(['app.dev_unrestricted_workspace' => true]);

        $client = Client::factory()->create();
        $member = User::factory()->create(['role' => UserRole::Team]);
        $admin = User::factory()->create(['role' => UserRole::Admin]);

        $this->actingAs($member);
        $this->withSession(['_token' => 'workspace-test-token'])
            ->post(route('clients.store'), [
                '_token' => 'workspace-test-token',
                'name' => 'Unauthorized client',
                'is_active' => true,
            ])->assertForbidden();
        $this->get(route('clients.meta.show', $client))->assertForbidden();
        $this->get(route('users.index'))->assertForbidden();

        $this->actingAs($admin)->get(route('users.index'))->assertOk();
    }
}
