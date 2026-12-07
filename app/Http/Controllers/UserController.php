<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateClientAssignmentsRequest;
use App\Models\Client;
use App\Models\User;
use App\UserRole;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class UserController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('users/index', [
            'users' => User::query()
                ->select(['id', 'name', 'email', 'role'])
                ->with('assignedClients:id,name')
                ->orderBy('name')
                ->orderBy('id')
                ->paginate(10),
            'clients' => Client::query()->orderBy('name')->orderBy('id')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request, CreatesNewUsers $createUser): RedirectResponse
    {
        $createUser->create($request->only(['name', 'email', 'password', 'password_confirmation']));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Team account created.')]);

        return to_route('users.index');
    }

    public function updateClients(UpdateClientAssignmentsRequest $request, User $user): RedirectResponse
    {
        DB::transaction(function () use ($request, $user): void {
            $teamMember = User::query()->lockForUpdate()->findOrFail($user->getKey());

            abort_unless($teamMember->role === UserRole::Team, 404);

            $teamMember->assignedClients()->sync($request->validated('client_ids', []));
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Client assignments updated.')]);

        return to_route('users.index');
    }
}
