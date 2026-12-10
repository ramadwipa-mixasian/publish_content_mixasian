<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveClientRequest;
use App\Models\Client;
use App\Models\ClientMetaConnection;
use App\Services\MetaGraph;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ClientController extends Controller
{
    public function index(Request $request, MetaGraph $meta): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(['all', 'active', 'inactive'])],
        ]);

        $search = $filters['search'] ?? '';
        $status = $filters['status'] ?? 'all';
        $user = $request->user();
        $canManage = $user->can('manage-workspace');

        $clients = Client::query()
            ->select(['id', 'name', 'is_active'])
            ->visibleTo($user)
            ->with('metaConnection:id,client_id,facebook_page_name,instagram_username')
            ->when($canManage, fn ($query) => $query->withCount('teamMembers'))
            ->when($search !== '', fn ($query) => $query->whereLike('name', '%'.$search.'%'))
            ->when($status !== 'all', fn ($query) => $query->where('is_active', $status === 'active'))
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(8)
            ->appends(['search' => $search, 'status' => $status]);
        $connectedClientIds = $clients->getCollection()
            ->filter(fn (Client $client): bool => $client->metaConnection !== null)
            ->modelKeys();

        return Inertia::render('clients/index', [
            'clients' => $clients,
            'clientProfilePictures' => $connectedClientIds === [] ? [] : Inertia::defer(fn (): array => $meta->profilePicturesForClients(
                ClientMetaConnection::query()
                    ->whereIn('client_id', $connectedClientIds)
                    ->get(['id', 'client_id', 'facebook_page_id', 'instagram_account_id', 'access_token', 'needs_reconnect', 'expires_at'])
            )),
            'filters' => ['search' => $search, 'status' => $status],
            'canManage' => $canManage,
            'today' => now('Asia/Makassar')->format('l d-m-Y'),
        ]);
    }

    public function store(SaveClientRequest $request): RedirectResponse
    {
        Client::create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Client added.')]);

        return to_route('clients.index');
    }

    public function update(SaveClientRequest $request, Client $client): RedirectResponse
    {
        $client->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Client updated.')]);

        return to_route('clients.index');
    }

    public function destroy(Client $client): RedirectResponse
    {
        $client->delete();
        Storage::disk('local')->deleteDirectory($client->contentStorageDirectory());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Client removed.')]);

        return to_route('clients.index');
    }
}
