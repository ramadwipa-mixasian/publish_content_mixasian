<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use App\UserRole;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ClientManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_clients_require_a_signed_in_user(): void
    {
        $this->get(route('clients.index'))->assertRedirect(route('login'));
        $this->get(route('users.index'))->assertRedirect(route('login'));
    }

    public function test_an_admin_can_create_edit_and_remove_clients(): void
    {
        $this->actingAs(User::factory()->create(['role' => UserRole::Admin]));

        $this->post(route('clients.store'), ['name' => '', 'is_active' => 'other'])
            ->assertSessionHasErrors(['name', 'is_active']);

        $this->post(route('clients.store'), ['name' => 'Studio A', 'is_active' => '1'])
            ->assertRedirect(route('clients.index'));

        $client = Client::query()->sole();
        $this->assertSame('Studio A', $client->name);
        $this->assertTrue($client->is_active);

        $this->put(route('clients.update', $client), ['name' => 'Studio B', 'is_active' => '0'])
            ->assertRedirect(route('clients.index'));
        $this->assertDatabaseHas('clients', ['id' => $client->id, 'name' => 'Studio B', 'is_active' => false]);

        $team = User::factory()->create();
        $team->assignedClients()->attach($client);
        $this->delete(route('clients.destroy', $client))->assertRedirect(route('clients.index'));

        $this->assertModelMissing($client);
        $this->assertDatabaseMissing('client_user', ['client_id' => $client->id]);
    }

    public function test_admin_client_filters_are_applied_across_pages(): void
    {
        $this->actingAs(User::factory()->create(['role' => UserRole::Admin]));

        Client::factory()->count(9)->sequence(fn ($sequence) => ['name' => 'Studio '.($sequence->index + 1)])->create();
        Client::factory()->create(['name' => 'Studio Inactive', 'is_active' => false]);
        Client::factory()->create(['name' => 'Agency']);

        $this->get(route('clients.index', ['search' => 'studio', 'status' => 'active', 'page' => 2]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('clients/index')
                ->where('canManage', true)
                ->where('clients.total', 9)
                ->where('clients.current_page', 2)
                ->has('clients.data', 1)
                ->where('clients.data.0.name', 'Studio 9')
                ->where('filters.search', 'studio')
                ->where('filters.status', 'active'));
    }

    public function test_team_members_can_only_view_assigned_clients(): void
    {
        $member = User::factory()->create();
        $assigned = Client::factory()->create(['name' => 'Assigned']);
        $unassigned = Client::factory()->create(['name' => 'Private']);
        $member->assignedClients()->attach($assigned);

        $this->actingAs($member->refresh())
            ->get(route('clients.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('clients/index')
                ->where('auth.user.role', 'team')
                ->where('canManage', false)
                ->has('clients.data', 1)
                ->where('clients.data.0.id', $assigned->id)
                ->missing('clients.data.0.team_members_count'));

        $this->get(route('clients.index', ['search' => $unassigned->name]))
            ->assertInertia(fn (Assert $page) => $page->has('clients.data', 0));

        $this->post(route('clients.store'), ['name' => 'Another client', 'is_active' => true])->assertForbidden();
        $this->put(route('clients.update', $assigned), ['name' => 'Renamed', 'is_active' => false])->assertForbidden();
        $this->delete(route('clients.destroy', $assigned))->assertForbidden();
    }
}
