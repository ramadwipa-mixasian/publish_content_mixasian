<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use App\UserRole;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ClientWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['inertia.ssr.enabled' => false]);
        Storage::fake('local');
        $this->travelTo(now('Asia/Makassar')->setDate(2026, 12, 7)->setTime(8, 0));
    }

    public function test_admin_sets_weekly_slots_and_can_deactivate_the_client(): void
    {
        $client = Client::factory()->create();
        $this->actingAs(User::factory()->create(['role' => UserRole::Admin]));

        $this->get(route('clients.show', ['client' => $client, 'tab' => 'detail']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('clients/show')
                ->where('tab', 'detail')
                ->where('canManage', true)
                ->where('metaAccount', null)
                ->has('weeklySchedule', 7)
                ->where('weeklySchedule.0.enabled', false));

        $days = $client->scheduleDays();
        $days[0] = ['enabled' => true, 'times' => ['16:00', '09:30', '09:30']];
        $days[1] = ['enabled' => true, 'times' => ['09:30']];

        $this->put(route('clients.weekly-schedule.update', $client), ['days' => $days])
            ->assertRedirect(route('clients.show', ['client' => $client, 'tab' => 'detail']));

        $this->assertSame(['09:30', '16:00'], $client->refresh()->scheduleDays()[0]['times']);

        $this->get(route('clients.show', $client))
            ->assertInertia(fn (Assert $page) => $page
                ->where('tab', 'publish')
                ->where('agenda.start', '2026-12-07')
                ->has('agenda.days', 2)
                ->where('agenda.days.0.slots.0.slot', '2026-12-07 09:30')
                ->where('agenda.days.0.slots.0.available', true)
                ->where('agenda.days.1.slots.0.slot', '2026-12-08 09:30'));

        $this->patch(route('clients.status.update', $client), ['is_active' => '0'])->assertRedirect();
        $this->post(route('clients.content.store', $client), $this->feed())->assertSessionHasErrors('media');

        $this->assertFalse($client->refresh()->is_active);
        $this->assertDatabaseCount('client_content_items', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_team_can_upload_a_private_carousel_draft_to_an_assigned_clients_slot(): void
    {
        $client = $this->clientWithSlots();
        $team = User::factory()->create();
        $team->assignedClients()->attach($client);
        $this->actingAs($team);

        $this->post(route('clients.content.store', $client), [
            ...$this->feed(),
            'slot' => '2026-12-07 09:30',
            'media' => [$this->image('first.png'), $this->image('second.png')],
            'status' => 'published',
        ])->assertRedirect(route('clients.show', ['client' => $client, 'week' => '2026-12-07']));

        $draft = $client->contentItems()->sole();
        $this->assertDatabaseHas('client_content_items', [
            'id' => $draft->id,
            'user_id' => $team->id,
            'status' => 'draft',
            'proposed_at' => '2026-12-07 01:30:00',
        ]);
        $this->assertCount(2, $draft->media);
        Storage::disk('local')->assertExists($draft->media[0]['path']);

        $this->get(route('clients.show', ['client' => $client, 'tab' => 'content']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('canManage', false)
                ->has('contents.data', 1)
                ->where('contents.data.0.status', 'draft')
                ->where('contents.data.0.proposedAt', '07 Dec 2026, 09:30')
                ->where('contents.data.0.author', $team->name)
                ->where('contents.data.0.media.0.name', 'first.png')
                ->missing('contents.data.0.media.0.path'));

        $this->get(route('clients.content.media', [$client, $draft, '0']))
            ->assertOk()
            ->assertHeader('Content-Type', 'image/png')
            ->assertHeader('X-Content-Type-Options', 'nosniff');

        $this->get(route('clients.show', $client))->assertInertia(fn (Assert $page) => $page
            ->where('agenda.days.0.slots.0.available', false)
            ->where('agenda.days.0.slots.0.content.title', $draft->title));
    }

    public function test_client_and_media_access_are_checked_for_every_request(): void
    {
        $allowed = Client::factory()->create();
        $other = Client::factory()->create();
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $team = User::factory()->create();
        $team->assignedClients()->attach($allowed);

        $this->get(route('clients.show', $allowed))->assertRedirect(route('login'));
        $this->post(route('clients.content.store', $allowed), $this->feed())->assertRedirect(route('login'));

        $this->actingAs($admin)->post(route('clients.content.store', $other), $this->feed())->assertRedirect();
        $draft = $other->contentItems()->sole();

        $this->actingAs($team)->get(route('clients.show', $other))->assertNotFound();
        $this->post(route('clients.content.store', $other), $this->feed())->assertNotFound();
        $this->get(route('clients.content.media', [$other, $draft, '0']))->assertNotFound();
        $this->get(route('clients.content.media', [$allowed, $draft, '0']))->assertNotFound();
        $this->put(route('clients.weekly-schedule.update', $allowed), ['days' => $allowed->scheduleDays()])->assertForbidden();
        $this->patch(route('clients.status.update', $allowed), ['is_active' => false])->assertForbidden();
    }

    public function test_invalid_and_already_occupied_slots_do_not_leave_extra_files(): void
    {
        $client = $this->clientWithSlots();
        $this->actingAs(User::factory()->create(['role' => UserRole::Admin]));

        $this->post(route('clients.content.store', $client), [
            ...$this->feed(),
            'slot' => '2026-12-07 11:00',
        ])->assertSessionHasErrors('slot');
        $this->assertSame([], Storage::disk('local')->allFiles());

        $this->post(route('clients.content.store', $client), [
            ...$this->feed(),
            'slot' => '2026-12-07 09:30',
        ])->assertSessionHasNoErrors();

        $this->post(route('clients.content.store', $client), [
            ...$this->feed(),
            'slot' => '2026-12-07 09:30',
        ])->assertSessionHasErrors('slot');
        $this->assertDatabaseCount('client_content_items', 1);
        $this->assertCount(1, Storage::disk('local')->allFiles());

        $this->delete(route('clients.destroy', $client))->assertRedirect(route('clients.index'));
        $this->assertDatabaseCount('client_content_items', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_upload_validates_format_and_stores_a_story_without_caption(): void
    {
        $client = Client::factory()->create();
        $this->actingAs(User::factory()->create(['role' => UserRole::Admin]));

        $this->post(route('clients.content.store', $client), [
            ...$this->feed(),
            'format' => 'reels',
        ])->assertSessionHasErrors('media.0');

        $this->post(route('clients.content.store', $client), [
            ...$this->feed(),
            'format' => 'story',
            'link_label' => 'See the collection',
        ])->assertRedirect(route('clients.show', ['client' => $client, 'tab' => 'content']));

        $this->assertDatabaseHas('client_content_items', [
            'client_id' => $client->id,
            'format' => 'story',
            'caption' => null,
            'link_label' => 'See the collection',
            'proposed_at' => null,
        ]);
    }

    public function test_an_existing_draft_can_be_placed_in_an_open_slot_and_rescheduled_without_uploading_again(): void
    {
        $client = $this->clientWithSlots();
        $days = $client->scheduleDays();
        $days[0] = ['enabled' => true, 'times' => ['09:30', '10:30']];
        $client->weekly_schedule = $days;
        $client->save();

        $member = User::factory()->create();
        $member->assignedClients()->attach($client);
        $this->actingAs($member);

        $this->post(route('clients.content.store', $client), $this->feed())->assertRedirect();
        $draft = $client->contentItems()->sole();

        $this->get(route('clients.show', $client))->assertInertia(fn (Assert $page) => $page
            ->where('unscheduledDrafts.0.id', $draft->id)
            ->where('selectedDraft', null));

        $this->get(route('clients.show', ['client' => $client, 'draft' => $draft->id]))
            ->assertInertia(fn (Assert $page) => $page->where('selectedDraft.id', $draft->id));

        $this->put(route('clients.content.schedule', [$client, $draft]), [
            'slot' => '2026-12-07 09:30',
            'from_unscheduled' => true,
        ])->assertRedirect(route('clients.show', ['client' => $client, 'week' => '2026-12-07']));

        $this->put(route('clients.content.schedule', [$client, $draft]), [
            'slot' => '2026-12-07 10:30',
            'from_unscheduled' => true,
        ])->assertSessionHasErrors('slot');

        $this->put(route('clients.content.schedule', [$client, $draft]), ['slot' => '2026-12-07 10:30'])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('client_content_items', [
            'id' => $draft->id,
            'status' => 'draft',
            'proposed_at' => '2026-12-07 02:30:00',
        ]);
        $this->assertCount(1, Storage::disk('local')->allFiles());

        $this->get(route('clients.show', $client))->assertInertia(fn (Assert $page) => $page
            ->has('unscheduledDrafts', 0)
            ->where('agenda.days.0.slots.0.available', true)
            ->where('agenda.days.0.slots.1.content.id', $draft->id));
    }

    public function test_scheduling_checks_open_slots_and_client_boundaries(): void
    {
        $client = $this->clientWithSlots();
        $other = $this->clientWithSlots();
        $this->actingAs(User::factory()->create(['role' => UserRole::Admin]));

        $this->post(route('clients.content.store', $client), [...$this->feed(), 'slot' => '2026-12-07 09:30'])->assertRedirect();
        $this->post(route('clients.content.store', $client), [...$this->feed(), 'title' => 'Second draft'])->assertRedirect();
        $draft = $client->contentItems()->where('title', 'Second draft')->sole();

        $this->put(route('clients.content.schedule', [$client, $draft]), ['slot' => '2026-12-07 09:30'])->assertSessionHasErrors('slot');
        $this->put(route('clients.content.schedule', [$client, $draft]), ['slot' => '2026-12-07 11:00'])->assertSessionHasErrors('slot');
        $this->put(route('clients.content.schedule', [$other, $draft]), ['slot' => '2026-12-07 09:30'])->assertNotFound();
        $this->get(route('clients.show', ['client' => $other, 'draft' => $draft->id]))->assertNotFound();
        $this->assertNull($draft->refresh()->proposed_at);
    }

    public function test_edit_keeps_the_slot_and_existing_media_until_a_replacement_is_saved(): void
    {
        $client = $this->clientWithSlots();
        $member = User::factory()->create();
        $member->assignedClients()->attach($client);
        $this->actingAs($member);
        $this->post(route('clients.content.store', $client), [...$this->feed(), 'slot' => '2026-12-07 09:30'])->assertRedirect();

        $draft = $client->contentItems()->sole();
        $original = $draft->media[0]['path'];
        $metadata = [
            'title' => 'Updated title',
            'format' => 'feed',
            'platforms' => ['instagram'],
            'caption' => 'Updated caption',
        ];

        $this->patch(route('clients.content.update', [$client, $draft]), $metadata)
            ->assertRedirect(route('clients.show', ['client' => $client, 'tab' => 'content']));
        $this->assertSame($original, $draft->refresh()->media[0]['path']);
        $this->assertSame($member->id, $draft->author?->id);
        $this->assertSame('2026-12-07 01:30:00', $draft->proposed_at?->format('Y-m-d H:i:s'));

        $this->patch(route('clients.content.update', [$client, $draft]), [...$metadata, 'format' => 'reels'])
            ->assertSessionHasErrors('media');
        Storage::disk('local')->assertExists($original);

        $this->post(route('clients.content.update', [$client, $draft], absolute: false).'?_method=PATCH', [
            ...$metadata,
            'media' => [$this->image('replacement.png')],
        ])->assertRedirect();
        Storage::disk('local')->assertMissing($original);
        Storage::disk('local')->assertExists($draft->refresh()->media[0]['path']);
        $this->assertSame('replacement.png', $draft->media[0]['name']);
        $this->assertSame('Updated title', $draft->title);
    }

    public function test_only_workspace_managers_can_delete_a_draft_and_the_slot_is_freed(): void
    {
        $client = $this->clientWithSlots();
        $member = User::factory()->create();
        $member->assignedClients()->attach($client);
        $this->actingAs($member);
        $this->post(route('clients.content.store', $client), [...$this->feed(), 'slot' => '2026-12-07 09:30'])->assertRedirect();
        $draft = $client->contentItems()->sole();

        $this->delete(route('clients.content.destroy', [$client, $draft]))->assertForbidden();
        $this->assertModelExists($draft);

        $this->actingAs(User::factory()->create(['role' => UserRole::Admin]))
            ->delete(route('clients.content.destroy', [$client, $draft]))->assertRedirect();
        $this->assertModelMissing($draft);
        Storage::disk('local')->assertMissing($draft->media[0]['path']);

        $this->get(route('clients.show', $client))->assertInertia(fn (Assert $page) => $page
            ->where('agenda.days.0.slots.0.available', true));
    }

    private function clientWithSlots(): Client
    {
        $client = Client::factory()->create();
        $days = $client->scheduleDays();
        $days[0] = ['enabled' => true, 'times' => ['09:30']];
        $client->weekly_schedule = $days;
        $client->save();

        return $client;
    }

    /** @return array{title: string, format: string, caption: string, platforms: list<string>, media: list<UploadedFile>} */
    private function feed(): array
    {
        return [
            'title' => 'Product launch',
            'format' => 'feed',
            'caption' => 'An upcoming launch.',
            'platforms' => ['facebook', 'instagram'],
            'media' => [$this->image('launch.png')],
        ];
    }

    private function image(string $name): UploadedFile
    {
        $bytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXeUAAAAASUVORK5CYII=');

        return UploadedFile::fake()->createWithContent($name, $bytes);
    }
}
