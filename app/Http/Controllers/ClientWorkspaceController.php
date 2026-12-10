<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveWeeklyScheduleRequest;
use App\Models\Client;
use App\Models\ClientContentItem;
use App\Services\ClientMetaSession;
use App\Services\MetaGraph;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ClientWorkspaceController extends Controller
{
    public function show(Request $request, Client $client, MetaGraph $meta, ClientMetaSession $metaSession): Response
    {
        $filters = $request->validate([
            'tab' => ['nullable', 'in:publish,content,detail,meta'],
            'week' => ['nullable', 'date_format:Y-m-d'],
            'draft' => ['nullable', 'integer', 'min:1'],
        ]);

        $tab = $filters['tab'] ?? 'publish';
        $canManage = $request->user()->can('manage-workspace');
        abort_if($tab === 'meta' && ! $canManage, 403);

        $connection = $client->metaConnection;
        $week = isset($filters['week'])
            ? CarbonImmutable::parse($filters['week'], ClientContentItem::TIMEZONE)->startOfWeek(CarbonInterface::MONDAY)
            : CarbonImmutable::now(ClientContentItem::TIMEZONE)->startOfWeek(CarbonInterface::MONDAY);

        $selectedDraft = $tab === 'publish' && isset($filters['draft'])
            ? $client->contentItems()->where('status', 'draft')->whereKey($filters['draft'])->firstOrFail(['id', 'title', 'format'])
            : null;

        return Inertia::render('clients/show', [
            'client' => $client->only(['id', 'name', 'is_active']),
            'connection' => $connection ? [
                ...$connection->only(['facebook_page_name', 'instagram_username']),
                'needs_reconnect' => $connection->requiresReconnect(),
            ] : null,
            'publishAccountPictures' => Inertia::optional(fn (): ?array => $connection && in_array($tab, ['publish', 'content'], true)
                ? $meta->profilePictures($connection)
                : null),
            'metaManagement' => $tab === 'meta' ? [
                'configured' => $meta->configured(),
                'connection' => $connection ? $meta->connectionDetails($connection) : null,
                'choices' => array_map(
                    fn (array $pair): array => Arr::only($pair, [
                        'facebook_page_id', 'facebook_page_name', 'instagram_account_id', 'instagram_username',
                    ]),
                    $metaSession->selection($request, $client) ?? [],
                ),
            ] : null,
            'canManage' => $canManage,
            'tab' => $tab,
            'selectedDraft' => $selectedDraft,
            'unscheduledDrafts' => $tab === 'publish' && $client->is_active && $selectedDraft === null
                ? $client->contentItems()->where('status', 'draft')->whereNull('proposed_at')
                    ->latest('id')->get(['id', 'title', 'format'])
                : [],
            'weeklySchedule' => $tab === 'detail' ? $client->scheduleDays() : null,
            'agenda' => $tab === 'publish' ? $this->agenda($client, $week) : null,
            'contents' => $tab === 'content' ? $client->contentItems()->with('author:id,name')
                ->latest('id')->paginate(10)->appends(['tab' => 'content'])
                ->through(fn (ClientContentItem $item) => $this->contentData($client, $item)) : null,
        ]);
    }

    public function updateSchedule(SaveWeeklyScheduleRequest $request, Client $client): RedirectResponse
    {
        $days = array_map(function (array $day): array {
            $times = array_values(array_unique(array_filter($day['times'], is_string(...))));
            sort($times, SORT_STRING);

            return ['enabled' => (bool) $day['enabled'], 'times' => $times];
        }, array_values($request->validated('days')));

        DB::transaction(function () use ($client, $days): void {
            $lockedClient = Client::query()->whereKey($client->id)->lockForUpdate()->firstOrFail();
            $lockedClient->weekly_schedule = $days;
            $lockedClient->save();
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Weekly schedule saved.']);

        return to_route('clients.show', ['client' => $client, 'tab' => 'detail']);
    }

    public function updateStatus(Request $request, Client $client): RedirectResponse
    {
        $client->update($request->validate(['is_active' => ['required', 'boolean']]));

        Inertia::flash('toast', ['type' => 'success', 'message' => $client->is_active ? 'Client activated.' : 'Client deactivated.']);

        return to_route('clients.show', ['client' => $client, 'tab' => 'detail']);
    }

    /** @return array<string, mixed> */
    private function agenda(Client $client, CarbonImmutable $week): array
    {
        $items = $client->contentItems()
            ->with('author:id,name')
            ->where('proposed_at', '>=', $week->utc())
            ->where('proposed_at', '<', $week->addWeek()->utc())
            ->orderBy('proposed_at')
            ->get()
            ->keyBy(fn (ClientContentItem $item): string => $item->proposed_at?->copy()->timezone(ClientContentItem::TIMEZONE)->format('Y-m-d H:i') ?? '');

        $days = [];
        foreach ($client->scheduleDays() as $index => $settings) {
            $date = $week->addDays($index);
            $dateKey = $date->toDateString();
            $times = $settings['enabled'] ? $settings['times'] : [];
            $dayItems = $items->filter(fn (ClientContentItem $item, string $slot): bool => str_starts_with($slot, $dateKey.' '));
            $slots = [];

            foreach ($times as $time) {
                $key = $dateKey.' '.$time;
                $slots[$key] = [
                    'time' => $time,
                    'slot' => $key,
                    'available' => ! $items->has($key) && CarbonImmutable::parse($key, ClientContentItem::TIMEZONE)->isFuture(),
                    'content' => null,
                ];
            }

            foreach ($dayItems as $key => $item) {
                $slots[$key] = [
                    'time' => substr($key, -5),
                    'slot' => $key,
                    'available' => false,
                    'content' => $this->contentData($client, $item),
                ];
            }

            if ($slots !== []) {
                ksort($slots);
                $days[] = [
                    'date' => $dateKey,
                    'day' => $date->format('l'),
                    'dayNumber' => $date->format('d'),
                    'month' => $date->format('M'),
                    'slots' => array_values($slots),
                ];
            }
        }

        return [
            'start' => $week->toDateString(),
            'previous' => $week->subWeek()->toDateString(),
            'next' => $week->addWeek()->toDateString(),
            'label' => $week->format('d M').' – '.$week->addDays(6)->format('d M Y'),
            'days' => $days,
        ];
    }

    /** @return array<string, mixed> */
    private function contentData(Client $client, ClientContentItem $item): array
    {
        return [
            ...$item->only(['id', 'title', 'format', 'status', 'platforms', 'caption', 'link_label']),
            'author' => $item->author?->name,
            'proposedAt' => $item->proposed_at?->copy()->timezone(ClientContentItem::TIMEZONE)->format('d M Y, H:i'),
            'media' => array_map(fn (array $file, int $index) => [
                'url' => route('clients.content.media', [$client, $item, $index], absolute: false),
                'name' => $file['name'],
                'video' => $file['mime'] === 'video/mp4',
            ], $item->media, array_keys($item->media)),
            'coverUrl' => $item->cover ? route('clients.content.media', [$client, $item, 'cover'], absolute: false) : null,
        ];
    }
}
