<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveClientRequest;
use App\Models\Client;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ClientController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(['all', 'active', 'inactive'])],
        ]);

        $search = $filters['search'] ?? '';
        $status = $filters['status'] ?? 'all';
        $user = $request->user();

        return Inertia::render('clients/index', [
            'clients' => Client::query()
                ->select(['id', 'name', 'is_active'])
                ->visibleTo($user)
                ->when($user->isAdmin(), fn ($query) => $query->withCount('teamMembers'))
                ->when($search !== '', fn ($query) => $query->whereLike('name', '%'.$search.'%'))
                ->when($status !== 'all', fn ($query) => $query->where('is_active', $status === 'active'))
                ->orderBy('name')
                ->orderBy('id')
                ->paginate(8)
                ->appends(['search' => $search, 'status' => $status]),
            'filters' => ['search' => $search, 'status' => $status],
            'canManage' => $user->isAdmin(),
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

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Client removed.')]);

        return to_route('clients.index');
    }
}
