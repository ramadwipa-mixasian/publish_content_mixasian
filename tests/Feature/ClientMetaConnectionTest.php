<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\ClientMetaConnection;
use App\Models\User;
use App\Services\MetaGraph;
use App\UserRole;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as MetaRequest;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ClientMetaConnectionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'inertia.ssr.enabled' => false,
            'services.meta.app_id' => '12345',
            'services.meta.app_secret' => 'test-app-secret',
            'services.meta.config_id' => '54321',
            'services.meta.redirect_uri' => 'https://mixasian.example/meta/callback',
            'services.meta.graph_version' => 'v27.0',
        ]);

        Http::preventStrayRequests();
    }

    public function test_the_removed_meta_photo_publication_endpoint_is_unavailable_to_an_admin(): void
    {
        $client = Client::factory()->create();
        $this->signInAsAdmin();
        $url = route('clients.meta.show', $client).'/photos';

        $this->get($url)->assertNotFound();
        $this->post($url)->assertNotFound();

        Http::assertNothingSent();
    }

    public function test_the_old_meta_url_redirects_to_the_management_tab(): void
    {
        $client = Client::factory()->create();
        $this->signInAsAdmin();

        $this->get(route('clients.meta.show', $client))
            ->assertRedirect($this->managementUrl($client));

        Http::assertNothingSent();
    }

    public function test_an_admin_can_authorize_select_and_store_a_page_and_its_linked_instagram_account(): void
    {
        $client = Client::factory()->create();
        $this->signInAsAdmin();
        $this->fakeAuthorization();
        Http::fake([
            '*/debug_token*' => Http::response(['data' => [
                'app_id' => '12345',
                'is_valid' => true,
                'expires_at' => 0,
                'data_access_expires_at' => now()->addDays(30)->timestamp,
            ]]),
            '*/12345678910?*' => Http::response(),
        ]);

        $state = $this->startFlow($client);

        $this->get(route('clients.meta.callback', ['state' => $state, 'code' => 'test-code']))
            ->assertRedirect($this->managementUrl($client));

        $this->get($this->managementUrl($client))
            ->assertInertia(fn (Assert $page) => $page
                ->component('clients/show')
                ->where('tab', 'meta')
                ->where('client.id', $client->id)
                ->where('metaManagement.configured', true)
                ->where('metaManagement.connection', null)
                ->has('metaManagement.choices', 1)
                ->where('metaManagement.choices.0.facebook_page_id', '12345678910')
                ->where('metaManagement.choices.0.instagram_username', 'mixasian.studio')
                ->missing('metaManagement.choices.0.access_token')
                ->missing('metaManagement.choices.0.instagram_user_access_token'))
            ->assertDontSee('synthetic-page-token')
            ->assertDontSee('synthetic-long-user-token');

        $this->post(route('clients.meta.store', $client), ['page_id' => '12345678910'])
            ->assertRedirect($this->managementUrl($client));

        $connection = $client->metaConnection()->sole();
        $this->assertSame('synthetic-page-token', $connection->access_token);
        $this->assertNotSame('synthetic-page-token', $connection->getRawOriginal('access_token'));
        $this->assertArrayNotHasKey('access_token', $connection->toArray());
        $this->assertSame('synthetic-long-user-token', $connection->instagram_user_access_token);
        $this->assertNotSame('synthetic-long-user-token', $connection->getRawOriginal('instagram_user_access_token'));
        $this->assertArrayNotHasKey('instagram_user_access_token', $connection->toArray());
        $this->assertSame('98765432101', $connection->instagram_account_id);
        $this->assertTrue($connection->expires_at->isFuture());

        $this->get($this->managementUrl($client))
            ->assertInertia(fn (Assert $page) => $page
                ->where('metaManagement.connection.instagram_username', 'mixasian.studio')
                ->where('metaManagement.connection.needs_reconnect', false)
                ->where('connectedClientCount', 1)
                ->missing('metaManagement.connection.access_token')
                ->has('metaManagement.choices', 0));

        Http::assertSent(fn (MetaRequest $request) => str_contains($request->url(), '/me/accounts?')
            && $request->hasHeader('Authorization', 'Bearer synthetic-long-user-token'));
        Http::assertSent(fn (MetaRequest $request) => str_contains($request->url(), '/oauth/access_token?')
            && str_contains($request->url(), 'fb_exchange_token=synthetic-short-user-token'));
    }

    public function test_profile_pictures_are_loaded_for_an_existing_connection_and_cached(): void
    {
        $client = Client::factory()->create();
        $this->connectedClient($client);
        $this->signInAsAdmin();

        Http::fake(['*/12345678910?*' => Http::response([
            'picture' => ['data' => ['url' => 'https://scontent.xx.fbcdn.net/page.jpg', 'is_silhouette' => false]],
            'instagram_business_account' => [
                'id' => '98765432101',
                'profile_picture_url' => 'https://scontent.xx.fbcdn.net/instagram.jpg',
            ],
        ])]);

        for ($request = 0; $request < 2; $request++) {
            $this->get($this->managementUrl($client))
                ->assertInertia(fn (Assert $page) => $page
                    ->where('metaManagement.connection.facebook_profile_picture_url', 'https://scontent.xx.fbcdn.net/page.jpg')
                    ->where('metaManagement.connection.instagram_profile_picture_url', 'https://scontent.xx.fbcdn.net/instagram.jpg')
                    ->missing('metaManagement.connection.access_token'))
                ->assertDontSee('synthetic-page-token');
        }

        Http::assertSentCount(1);
        Http::assertSent(fn (MetaRequest $request) => $request->method() === 'GET'
            && $request->hasHeader('Authorization', 'Bearer synthetic-page-token'));
    }

    public function test_assigned_team_can_view_connection_summary_without_fetching_meta(): void
    {
        $client = Client::factory()->create();
        $this->connectedClient($client)->update(['instagram_user_access_token' => 'synthetic-instagram-token']);
        $unassigned = Client::factory()->create();
        $this->connectedClient($unassigned);
        $member = User::factory()->create(['role' => UserRole::Team]);
        $member->assignedClients()->attach($client);
        $this->actingAs($member);

        Http::fake();

        $this->get(route('clients.show', ['client' => $unassigned, 'tab' => 'detail']))->assertNotFound();

        foreach (['publish', 'content', 'detail'] as $tab) {
            $this->get(route('clients.show', ['client' => $client, 'tab' => $tab]))
                ->assertInertia(fn (Assert $page) => $page
                    ->where('tab', $tab)
                    ->where('canManage', false)
                    ->where('connection', [
                        'facebook_page_name' => 'Mixasian Studio',
                        'instagram_username' => 'mixasian.studio',
                        'needs_reconnect' => false,
                    ])
                    ->missing('metaAccount')
                    ->missing('publishAccountPictures')
                    ->where('metaManagement', null))
                ->assertDontSee('synthetic-page-token')
                ->assertDontSee('synthetic-instagram-token');
        }

        Http::assertNothingSent();
    }

    public function test_publishing_account_pictures_load_on_demand_for_an_assigned_client(): void
    {
        $client = Client::factory()->create();
        $this->connectedClient($client);
        $unassigned = Client::factory()->create();
        $this->connectedClient($unassigned);
        $member = User::factory()->create(['role' => UserRole::Team]);
        $member->assignedClients()->attach($client);
        $this->actingAs($member);

        Http::fake(['*/12345678910?*' => Http::response([
            'picture' => ['data' => ['url' => 'https://scontent.xx.fbcdn.net/page.jpg']],
            'instagram_business_account' => [
                'id' => '98765432101',
                'profile_picture_url' => 'https://scontent.xx.fbcdn.net/instagram.jpg',
            ],
        ])]);

        $page = $this->get(route('clients.show', $client))->viewData('page');
        $this->get(route('clients.show', $unassigned), [
            'X-Inertia' => 'true',
            'X-Inertia-Version' => $page['version'],
            'X-Inertia-Partial-Component' => 'clients/show',
            'X-Inertia-Partial-Data' => 'publishAccountPictures',
        ])->assertNotFound();
        Http::assertNothingSent();

        $this->get(route('clients.show', ['client' => $client, 'tab' => 'detail']))
            ->assertInertia(fn (Assert $page) => $page
                ->reloadOnly('publishAccountPictures', fn (Assert $partial) => $partial
                    ->where('publishAccountPictures', null)));
        Http::assertNothingSent();

        foreach (['publish', 'content'] as $tab) {
            $this->get(route('clients.show', ['client' => $client, 'tab' => $tab]))
                ->assertInertia(fn (Assert $page) => $page
                    ->missing('publishAccountPictures')
                    ->reloadOnly('publishAccountPictures', fn (Assert $partial) => $partial
                        ->where('publishAccountPictures', [
                            'facebook_profile_picture_url' => 'https://scontent.xx.fbcdn.net/page.jpg',
                            'instagram_profile_picture_url' => 'https://scontent.xx.fbcdn.net/instagram.jpg',
                        ])));
        }

        Http::assertSentCount(1);
    }

    public function test_publishing_account_pictures_use_fallbacks_when_meta_is_unavailable(): void
    {
        $client = Client::factory()->create();
        $this->connectedClient($client);
        $this->signInAsAdmin();
        Http::fake(['*/12345678910?*' => Http::response([], 503)]);

        $this->get(route('clients.show', $client))
            ->assertInertia(fn (Assert $page) => $page
                ->reloadOnly('publishAccountPictures', fn (Assert $partial) => $partial
                    ->where('publishAccountPictures', [
                        'facebook_profile_picture_url' => null,
                        'instagram_profile_picture_url' => null,
                    ])));

        Http::assertSentCount(1);
    }

    public function test_profile_pictures_fall_back_during_meta_outages_and_retry_after_a_minute(): void
    {
        $client = Client::factory()->create();
        $this->connectedClient($client);
        $this->signInAsAdmin();

        Http::fake(['*/12345678910?*' => Http::sequence()
            ->push([], 503)
            ->push([
                'picture' => ['data' => ['url' => 'https://scontent.xx.fbcdn.net/page.jpg']],
                'instagram_business_account' => [
                    'id' => '1234',
                    'profile_picture_url' => 'https://scontent.xx.fbcdn.net/other-account.jpg',
                ],
            ])]);

        for ($request = 0; $request < 2; $request++) {
            $this->get($this->managementUrl($client))
                ->assertInertia(fn (Assert $page) => $page
                    ->where('metaManagement.connection.facebook_profile_picture_url', null)
                    ->where('metaManagement.connection.instagram_profile_picture_url', null)
                    ->where('metaManagement.connection.needs_reconnect', false));
        }

        Http::assertSentCount(1);
        $this->travel(61)->seconds();

        $this->get($this->managementUrl($client))
            ->assertInertia(fn (Assert $page) => $page
                ->where('metaManagement.connection.facebook_profile_picture_url', 'https://scontent.xx.fbcdn.net/page.jpg')
                ->where('metaManagement.connection.instagram_profile_picture_url', null));

        Http::assertSentCount(2);
    }

    public function test_the_callback_rejects_missing_mismatched_expired_and_reused_oauth_state(): void
    {
        $client = Client::factory()->create();
        $this->signInAsAdmin();

        $this->get(route('clients.meta.callback', ['state' => 'unexpected', 'code' => 'test-code']))
            ->assertRedirect(route('clients.index'));

        $state = $this->startFlow($client);
        $this->get(route('clients.meta.callback', ['state' => 'different', 'code' => 'test-code']))
            ->assertRedirect(route('clients.index'));
        $this->travel(11)->minutes();
        $this->get(route('clients.meta.callback', ['state' => $state, 'code' => 'test-code']))
            ->assertRedirect(route('clients.index'));
        $this->travelBack();

        $state = $this->startFlow($client);
        $this->get(route('clients.meta.callback', ['state' => $state, 'error' => 'access_denied']))
            ->assertRedirect($this->managementUrl($client));
        $this->get(route('clients.meta.callback', ['state' => $state, 'code' => 'test-code']))
            ->assertRedirect(route('clients.index'));

        Http::assertNothingSent();
        $this->assertDatabaseCount('client_meta_connections', 0);
    }

    public function test_selections_cannot_be_reused_for_another_client_or_submit_an_unlisted_page(): void
    {
        $client = Client::factory()->create();
        $unrelated = Client::factory()->create();
        $this->signInAsAdmin();
        $this->fakeAuthorization();

        $state = $this->startFlow($client);
        $this->get(route('clients.meta.callback', ['state' => $state, 'code' => 'test-code']))
            ->assertRedirect($this->managementUrl($client));

        $this->post(route('clients.meta.store', $unrelated), ['page_id' => '12345678910'])
            ->assertRedirect($this->managementUrl($unrelated));
        $this->get($this->managementUrl($unrelated))
            ->assertInertia(fn (Assert $page) => $page->has('metaManagement.choices', 0));
        $this->from($this->managementUrl($client))
            ->post(route('clients.meta.store', $client), ['page_id' => '9999999'])
            ->assertRedirect($this->managementUrl($client))
            ->assertSessionHasErrors('page_id');
        $this->assertDatabaseCount('client_meta_connections', 0);
        Http::assertNotSent(fn (MetaRequest $request) => str_contains($request->url(), '/debug_token'));
    }

    public function test_missing_permissions_do_not_make_accounts_selectable(): void
    {
        $client = Client::factory()->create();
        $this->signInAsAdmin();
        $this->fakeAuthorization(['pages_show_list']);

        $state = $this->startFlow($client);
        $this->get(route('clients.meta.callback', ['state' => $state, 'code' => 'test-code']))
            ->assertRedirect($this->managementUrl($client))
            ->assertInertiaFlash(
                'toast.message',
                'Meta did not grant pages_read_engagement, pages_manage_posts, instagram_basic, instagram_content_publish. Review these permissions in Meta and connect again.',
            );

        $this->get($this->managementUrl($client))
            ->assertInertia(fn (Assert $page) => $page->has('metaManagement.choices', 0));
        Http::assertNotSent(fn (MetaRequest $request) => str_contains($request->url(), '/me/accounts'));
    }

    public function test_token_checks_mark_explicitly_invalid_tokens_and_disconnect_deletes_only_the_selected_connection(): void
    {
        $client = Client::factory()->create();
        $other = Client::factory()->create();
        $connection = $this->connectedClient($client);
        $otherConnection = $this->connectedClient($other);
        $this->signInAsAdmin();

        Http::fake(['*/debug_token*' => Http::sequence()
            ->push(['error' => ['code' => 2]], 503)
            ->push(['data' => ['is_valid' => false]])]);

        $this->post(route('clients.meta.check', $client))->assertRedirect($this->managementUrl($client));
        $this->assertFalse($connection->refresh()->needs_reconnect);

        $this->post(route('clients.meta.check', $client))->assertRedirect($this->managementUrl($client));
        $this->assertTrue($connection->refresh()->needs_reconnect);

        $this->delete(route('clients.meta.destroy', $client))->assertRedirect($this->managementUrl($client));
        $this->assertModelMissing($connection);
        $this->assertModelExists($otherConnection);
    }

    public function test_only_admins_can_manage_connections_and_team_sees_only_assigned_client_metadata(): void
    {
        $assigned = Client::factory()->create();
        $unassigned = Client::factory()->create();
        $this->connectedClient($assigned);
        $this->connectedClient($unassigned);
        $member = User::factory()->create(['role' => UserRole::Team]);
        $member->assignedClients()->attach($assigned);

        $this->get(route('clients.meta.show', $assigned))->assertRedirect(route('login'));
        $this->get($this->managementUrl($assigned))->assertRedirect(route('login'));
        $this->actingAs($member);
        $this->get(route('clients.meta.show', $assigned))->assertForbidden();
        $this->get($this->managementUrl($assigned))->assertForbidden();
        $this->get($this->managementUrl($unassigned))->assertNotFound();
        $this->post(route('clients.meta.start', $assigned))->assertForbidden();
        $this->get(route('clients.meta.callback'))->assertForbidden();
        $this->post(route('clients.meta.store', $assigned))->assertForbidden();
        $this->post(route('clients.meta.check', $assigned))->assertForbidden();
        $this->delete(route('clients.meta.destroy', $assigned))->assertForbidden();

        $this->get(route('clients.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('connectedClientCount', 1)
                ->has('clients.data', 1)
                ->where('clients.data.0.meta_connection.facebook_page_name', 'Mixasian Studio')
                ->missing('clients.data.0.meta_connection.access_token'));
        Http::assertNothingSent();
    }

    public function test_client_list_defers_pictures_for_assigned_clients_and_keeps_working_on_meta_failure(): void
    {
        $assigned = Client::factory()->create();
        $unavailable = Client::factory()->create();
        $unassigned = Client::factory()->create();
        $this->connectedClient($assigned);
        $this->connectedClient($unavailable)->update(['facebook_page_id' => '55555555']);
        $this->connectedClient($unassigned)->update(['facebook_page_id' => '66666666']);

        $member = User::factory()->create(['role' => UserRole::Team]);
        $member->assignedClients()->attach([$assigned->id, $unavailable->id]);
        $this->actingAs($member);

        $failedConnection = Http::failedConnection();
        $failedAttempts = 0;
        Http::fake([
            '*/12345678910?*' => Http::response([
                'picture' => ['data' => ['url' => 'https://scontent.xx.fbcdn.net/page.jpg']],
                'instagram_business_account' => [
                    'id' => '98765432101',
                    'profile_picture_url' => 'https://scontent.xx.fbcdn.net/instagram.jpg',
                ],
            ]),
            '*/55555555?*' => function (MetaRequest $request) use ($failedConnection, &$failedAttempts) {
                $failedAttempts++;

                return $failedConnection($request);
            },
        ]);

        $page = $this->get(route('clients.index'))
            ->assertInertia(fn (Assert $props) => $props
                ->has('clients.data', 2)
                ->missing('clientProfilePictures'));

        Http::assertNothingSent();

        $page->assertInertia(fn (Assert $props) => $props
            ->loadDeferredProps(fn (Assert $deferred) => $deferred
                ->has('clientProfilePictures', 2)
                ->where("clientProfilePictures.{$assigned->id}", [
                    'facebook_profile_picture_url' => 'https://scontent.xx.fbcdn.net/page.jpg',
                    'instagram_profile_picture_url' => 'https://scontent.xx.fbcdn.net/instagram.jpg',
                ])
                ->where("clientProfilePictures.{$unavailable->id}", [
                    'facebook_profile_picture_url' => null,
                    'instagram_profile_picture_url' => null,
                ])
                ->missing("clientProfilePictures.{$unassigned->id}")));

        $page->assertInertia(fn (Assert $props) => $props->loadDeferredProps(fn (Assert $deferred) => $deferred
            ->has('clientProfilePictures', 2)));
        Http::assertSentCount(1);
        $this->assertSame(1, $failedAttempts);
    }

    public function test_an_unconfigured_app_shows_setup_state_without_redirecting_to_meta(): void
    {
        $client = Client::factory()->create();
        $this->signInAsAdmin();
        config(['services.meta.app_secret' => null]);

        $this->get($this->managementUrl($client))
            ->assertInertia(fn (Assert $page) => $page->where('metaManagement.configured', false));
        $this->post(route('clients.meta.start', $client))->assertRedirect($this->managementUrl($client));
        Http::assertNothingSent();
    }

    private function managementUrl(Client $client): string
    {
        return route('clients.show', ['client' => $client, 'tab' => 'meta']);
    }

    private function signInAsAdmin(): void
    {
        $this->actingAs(User::factory()->create(['role' => UserRole::Admin]));
    }

    private function startFlow(Client $client): string
    {
        $response = $this->post(route('clients.meta.start', $client), [], ['X-Inertia' => 'true']);
        $response->assertStatus(409);
        $location = $response->headers->get('X-Inertia-Location');
        $this->assertSame('www.facebook.com', parse_url($location, PHP_URL_HOST));
        $query = parse_url($location, PHP_URL_QUERY);
        if (! is_string($query)) {
            $this->fail('Meta authorization URL must include query parameters.');
        }

        parse_str($query, $parameters);
        $this->assertSame('54321', $parameters['config_id']);
        $this->assertSame('https://mixasian.example/meta/callback', $parameters['redirect_uri']);
        $this->assertSame('code', $parameters['response_type']);

        $state = $parameters['state'] ?? null;
        if (! is_string($state)) {
            $this->fail('Meta authorization URL must include a single state string.');
        }
        $this->assertSame(64, strlen($state));

        return $state;
    }

    /** @param list<string> $permissions */
    private function fakeAuthorization(array $permissions = MetaGraph::PUBLISH_PERMISSIONS): void
    {
        Http::fake([
            '*/oauth/access_token*' => Http::sequence()
                ->push(['access_token' => 'synthetic-short-user-token'])
                ->push(['access_token' => 'synthetic-long-user-token']),
            '*/me/permissions?*' => Http::response(['data' => array_map(fn (string $permission) => [
                'permission' => $permission, 'status' => 'granted',
            ], $permissions)]),
            '*/me/accounts?*' => Http::response(['data' => [
                [
                    'id' => '11111111222',
                    'name' => 'Page without publishing permission',
                    'tasks' => ['ANALYZE'],
                    'access_token' => 'another-test-token',
                    'instagram_business_account' => ['id' => '54443', 'username' => 'another.page'],
                ],
                [
                    'id' => '12345678910',
                    'name' => 'Mixasian Studio',
                    'tasks' => ['CREATE_CONTENT'],
                    'access_token' => 'synthetic-page-token',
                    'instagram_business_account' => ['id' => '98765432101', 'username' => 'mixasian.studio'],
                ],
            ]]),
        ]);
    }

    private function connectedClient(Client $client): ClientMetaConnection
    {
        return $client->metaConnection()->create([
            'facebook_page_id' => '12345678910',
            'facebook_page_name' => 'Mixasian Studio',
            'instagram_account_id' => '98765432101',
            'instagram_username' => 'mixasian.studio',
            'access_token' => 'synthetic-page-token',
            'checked_at' => now(),
            'needs_reconnect' => false,
        ]);
    }
}
