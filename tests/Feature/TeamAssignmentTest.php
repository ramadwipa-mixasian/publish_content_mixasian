<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use App\UserRole;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TeamAssignmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_admin_can_create_a_team_account_without_changing_their_own_session(): void
    {
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $this->actingAs($admin);

        $this->post(route('users.store'), [
            'name' => 'Team member',
            'email' => 'Member@example.com',
            'password' => 'long-team-password',
            'password_confirmation' => 'long-team-password',
            'role' => 'admin',
        ])->assertRedirect(route('users.index'));

        $member = User::query()->where('email', 'member@example.com')->sole();

        $this->assertSame(UserRole::Team, $member->role);
        $this->assertTrue(Hash::check('long-team-password', $member->password));
        $this->assertAuthenticatedAs($admin);
    }

    public function test_an_admin_can_assign_multiple_clients_and_then_revoke_the_assignments(): void
    {
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $first = User::factory()->create(['name' => 'First Member']);
        $second = User::factory()->create();
        [$one, $two] = Client::factory()->count(2)->create();
        $second->assignedClients()->attach($one);

        $this->actingAs($admin)
            ->put(route('users.clients.update', $first), ['client_ids' => [$one->id, $two->id]])
            ->assertRedirect(route('users.index'));

        $this->assertEqualsCanonicalizing([$one->id, $two->id], $first->assignedClients()->pluck('clients.id')->all());
        $this->assertDatabaseCount('client_user', 3);

        $this->get(route('users.index'))->assertInertia(fn (Assert $page) => $page
            ->component('users/index')
            ->has('users.data', 3)
            ->has('clients', 2));

        $this->put(route('users.clients.update', $first))->assertRedirect(route('users.index'));

        $this->assertDatabaseMissing('client_user', ['user_id' => $first->id]);
        $this->assertDatabaseHas('client_user', ['user_id' => $second->id, 'client_id' => $one->id]);

        $this->actingAs($first->refresh())
            ->get(route('clients.index'))
            ->assertInertia(fn (Assert $page) => $page->has('clients.data', 0));
    }

    public function test_invalid_and_duplicate_assignments_leave_existing_assignments_intact(): void
    {
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $member = User::factory()->create();
        $client = Client::factory()->create();
        $member->assignedClients()->attach($client);

        $this->actingAs($admin)
            ->put(route('users.clients.update', $member), ['client_ids' => [$client->id, $client->id, $client->id + 1]])
            ->assertSessionHasErrors(['client_ids.0', 'client_ids.1', 'client_ids.2']);
        $this->assertDatabaseCount('client_user', 1);
        $this->assertDatabaseHas('client_user', ['user_id' => $member->id, 'client_id' => $client->id]);

        $this->put(route('users.clients.update', $admin), ['client_ids' => [$client->id]])->assertNotFound();
    }

    public function test_team_members_cannot_open_user_management_or_change_assignments(): void
    {
        $member = User::factory()->create();
        $client = Client::factory()->create();

        $this->actingAs($member);
        $this->get(route('users.index'))->assertForbidden();
        $this->post(route('users.store'))->assertForbidden();
        $this->put(route('users.clients.update', $member), ['client_ids' => [$client->id]])->assertForbidden();
        $this->assertDatabaseCount('client_user', 0);
    }
}
