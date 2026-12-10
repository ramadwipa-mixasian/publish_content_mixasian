<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreClientContentRequest;
use App\Models\Client;
use App\Models\ClientContentItem;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Throwable;

class ClientContentController extends Controller
{
    public function store(StoreClientContentRequest $request, Client $client): RedirectResponse
    {
        $this->validateAvailableClient($client);
        $data = $request->validated();
        $slot = isset($data['slot']) ? $this->parseSlot($data['slot']) : null;
        $directory = $client->contentStorageDirectory().'/'.Str::uuid();

        try {
            $media = array_map(fn (UploadedFile $file) => $this->storeFile($file, $directory), $data['media']);
            $cover = isset($data['cover']) ? $this->storeFile($data['cover'], $directory) : null;

            DB::transaction(function () use ($client, $request, $data, $media, $cover, $slot): void {
                $lockedClient = $this->lockClient($client);
                $this->validateAvailableClient($lockedClient);

                $lockedClient->contentItems()->create([
                    ...$this->contentFields($data),
                    'user_id' => $request->user()->getAuthIdentifier(),
                    'media' => $media,
                    'cover' => $cover,
                    'proposed_at' => $slot ? $this->availableSlot($lockedClient, $slot) : null,
                ]);
            });
        } catch (Throwable $exception) {
            Storage::disk('local')->deleteDirectory($directory);

            throw $exception;
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Draft saved.']);

        return $slot ? $this->agendaRedirect($client, $slot) : $this->contentRedirect($client);
    }

    public function update(StoreClientContentRequest $request, Client $client, ClientContentItem $contentItem): RedirectResponse
    {
        $data = $request->validated();
        $directory = $client->contentStorageDirectory().'/'.Str::uuid();

        try {
            $media = isset($data['media']) ? array_map(fn (UploadedFile $file) => $this->storeFile($file, $directory), $data['media']) : null;
            $cover = isset($data['cover']) ? $this->storeFile($data['cover'], $directory) : null;

            $replaced = DB::transaction(function () use ($client, $contentItem, $data, $media, $cover): array {
                $draft = $this->lockDraft($this->lockClient($client), $contentItem);

                if ($media === null && $draft->format !== $data['format']) {
                    throw ValidationException::withMessages(['media' => 'Choose new media when changing the content type.']);
                }

                $replaceCover = $cover !== null || $data['format'] !== 'reels' || ($data['remove_cover'] ?? false);
                $replaced = $media === null ? [] : $draft->media;
                if ($replaceCover && $draft->cover !== null) {
                    $replaced[] = $draft->cover;
                }

                $draft->update([
                    ...$this->contentFields($data),
                    'media' => $media ?? $draft->media,
                    'cover' => $replaceCover ? $cover : $draft->cover,
                ]);

                return $replaced;
            });
        } catch (Throwable $exception) {
            Storage::disk('local')->deleteDirectory($directory);

            throw $exception;
        }

        Storage::disk('local')->delete(array_column($replaced, 'path'));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Draft updated.']);

        return $this->contentRedirect($client);
    }

    public function destroy(Client $client, ClientContentItem $contentItem): RedirectResponse
    {
        $files = DB::transaction(function () use ($client, $contentItem): array {
            $draft = $this->lockDraft($this->lockClient($client), $contentItem);
            $files = $draft->media;
            if ($draft->cover !== null) {
                $files[] = $draft->cover;
            }
            $draft->delete();

            return $files;
        });

        Storage::disk('local')->delete(array_column($files, 'path'));
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Draft deleted.']);

        return $this->contentRedirect($client);
    }

    public function schedule(Request $request, Client $client, ClientContentItem $contentItem): RedirectResponse
    {
        $data = $request->validate([
            'slot' => ['required', 'date_format:Y-m-d H:i'],
            'from_unscheduled' => ['sometimes', 'boolean'],
        ]);
        $slot = $this->parseSlot($data['slot']);

        DB::transaction(function () use ($client, $contentItem, $slot, $data): void {
            $lockedClient = $this->lockClient($client);
            $this->validateAvailableClient($lockedClient, field: 'slot');
            $draft = $this->lockDraft($lockedClient, $contentItem);
            if (($data['from_unscheduled'] ?? false) && $draft->proposed_at !== null && ! $draft->proposed_at->equalTo($slot)) {
                throw ValidationException::withMessages(['slot' => 'This draft is already on the schedule. Choose another draft.']);
            }

            $draft->update(['proposed_at' => $this->availableSlot($lockedClient, $slot, $draft->id)]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Draft added to the schedule.']);

        return $this->agendaRedirect($client, $slot);
    }

    public function media(Client $client, ClientContentItem $contentItem, string $asset): BinaryFileResponse
    {
        $file = $asset === 'cover' ? $contentItem->cover : $contentItem->media[(int) $asset] ?? null;
        abort_if($file === null, 404);

        $disk = Storage::disk('local');
        abort_unless($disk->exists($file['path']), 404);

        return response()->file($disk->path($file['path']), [
            'Content-Type' => $file['mime'],
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
            'Cross-Origin-Resource-Policy' => 'same-origin',
        ]);
    }

    /** @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    private function contentFields(array $data): array
    {
        return [
            ...Arr::only($data, ['title', 'format', 'platforms']),
            'caption' => $data['caption'] ?? null,
            'link_label' => $data['link_label'] ?? null,
        ];
    }

    private function lockClient(Client $client): Client
    {
        return Client::query()->whereKey($client->id)->lockForUpdate()->firstOrFail();
    }

    private function lockDraft(Client $client, ClientContentItem $item): ClientContentItem
    {
        return $client->contentItems()->whereKey($item->id)->where('status', 'draft')->lockForUpdate()->firstOrFail();
    }

    private function parseSlot(string $value): CarbonImmutable
    {
        return CarbonImmutable::parse($value, ClientContentItem::TIMEZONE);
    }

    private function availableSlot(Client $client, CarbonImmutable $slot, ?int $draftId = null): CarbonImmutable
    {
        $day = $client->scheduleDays()[$slot->dayOfWeekIso - 1];
        if (! $slot->isFuture() || ! $day['enabled'] || ! in_array($slot->format('H:i'), $day['times'], true)) {
            throw ValidationException::withMessages(['slot' => 'This slot is no longer available. Choose another slot.']);
        }

        $utc = $slot->utc();
        if ($client->contentItems()->where('proposed_at', $utc)->when($draftId !== null, fn ($query) => $query->whereKeyNot($draftId))->exists()) {
            throw ValidationException::withMessages(['slot' => 'This slot already contains a draft. Choose another slot.']);
        }

        return $utc;
    }

    private function agendaRedirect(Client $client, CarbonImmutable $slot): RedirectResponse
    {
        return to_route('clients.show', ['client' => $client, 'week' => $slot->startOfWeek(CarbonInterface::MONDAY)->toDateString()]);
    }

    private function contentRedirect(Client $client): RedirectResponse
    {
        return to_route('clients.show', ['client' => $client, 'tab' => 'content']);
    }

    private function validateAvailableClient(Client $client, string $field = 'media'): void
    {
        if (! $client->is_active) {
            throw ValidationException::withMessages([$field => 'Activate this client before adding content.']);
        }
    }

    /** @return array{path: string, name: string, mime: string} */
    private function storeFile(UploadedFile $file, string $directory): array
    {
        $path = $file->store($directory, 'local');

        if ($path === false) {
            throw new RuntimeException('Unable to save the uploaded content.');
        }

        return [
            'path' => $path,
            'name' => Str::limit($file->getClientOriginalName(), 180, ''),
            'mime' => $file->getMimeType() ?? 'application/octet-stream',
        ];
    }
}
