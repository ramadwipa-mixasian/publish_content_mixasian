<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Services\ClientMetaSession;
use App\Services\MetaApiException;
use App\Services\MetaGraph;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class ClientMetaController extends Controller
{
    public function show(Client $client): RedirectResponse
    {
        return $this->backToManagement($client);
    }

    public function start(Request $request, Client $client, MetaGraph $meta): HttpResponse
    {
        if (! $meta->configured()) {
            return $this->feedback($client, 'error', 'Set up the Meta App configuration before connecting.');
        }

        $state = Str::random(64);

        $request->session()->put(ClientMetaSession::KEY, [
            'user_id' => $request->user()->getAuthIdentifier(),
            'client_id' => $client->getKey(),
            'state' => $state,
            'expires_at' => now()->addMinutes(10)->timestamp,
        ]);

        $response = Inertia::location($meta->authorizationUrl($state));
        $response->headers->set('Referrer-Policy', 'no-referrer');

        return $response;
    }

    public function callback(Request $request, MetaGraph $meta, ClientMetaSession $metaSession): RedirectResponse
    {
        $flow = $metaSession->flow($request);
        $state = $request->query('state');

        if ($flow === null || ! is_string($state)
            || $flow['state'] === null || ! hash_equals($flow['state'], $state)) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'The Meta connection request expired or could not be verified. Start the connection again.']);

            return to_route('clients.index')->header('Referrer-Policy', 'no-referrer');
        }

        $request->session()->forget(ClientMetaSession::KEY);
        $client = Client::query()->whereKey($flow['client_id'])->firstOrFail();
        $code = $request->query('code');

        if (! $meta->configured() || $request->query('error') !== null || ! is_string($code) || $code === '' || strlen($code) > 4096) {
            return $this->feedback($client, 'error', 'Meta authorization was not completed. Start the connection again.');
        }

        try {
            $pairs = $meta->pagePairs($code);
        } catch (MetaApiException $exception) {
            return $this->feedback($client, 'error', $exception->getMessage());
        }

        if ($pairs === []) {
            return $this->feedback($client, 'error', 'No eligible Facebook Page was found. Check that it is linked to Instagram Business and that you have permission to create content.');
        }

        $request->session()->put(ClientMetaSession::KEY, [
            'user_id' => $request->user()->getAuthIdentifier(),
            'client_id' => $flow['client_id'],
            'expires_at' => now()->addMinutes(10)->timestamp,
            'choices' => Crypt::encrypt($pairs),
        ]);

        return $this->backToManagement($client);
    }

    public function store(Request $request, Client $client, MetaGraph $meta, ClientMetaSession $metaSession): RedirectResponse
    {
        $pairs = $metaSession->selection($request, $client);

        if ($pairs === null || ! $meta->configured()) {
            return $this->feedback($client, 'error', 'Start the Meta connection again to choose a Page.');
        }

        $validated = $request->validate(['page_id' => ['required', 'string', 'max:32']]);
        $pair = array_column($pairs, null, 'facebook_page_id')[$validated['page_id']] ?? null;

        if ($pair === null) {
            throw ValidationException::withMessages(['page_id' => 'Choose one of the Pages authorized in Meta.']);
        }

        try {
            $token = $meta->inspectToken($pair['access_token']);
        } catch (MetaApiException $exception) {
            return $this->feedback($client, 'error', $exception->getMessage());
        }

        if (! $token['valid']) {
            $request->session()->forget(ClientMetaSession::KEY);

            return $this->feedback($client, 'error', 'Meta did not verify the Page token. Start the connection again.');
        }

        $client->metaConnection()->updateOrCreate([], [
            ...$pair,
            'instagram_user_access_token' => $pair['instagram_user_access_token'] ?? null,
            'expires_at' => $token['expires_at'],
            'checked_at' => now(),
            'needs_reconnect' => false,
        ]);
        $request->session()->forget(ClientMetaSession::KEY);

        return $this->feedback($client, 'success', 'Facebook Page and Instagram connected.');
    }

    public function check(Client $client, MetaGraph $meta): RedirectResponse
    {
        $connection = $client->metaConnection()->firstOrFail();

        if (! $meta->configured()) {
            return $this->feedback($client, 'error', 'Set up the Meta App configuration before checking the token.');
        }

        try {
            $token = $meta->inspectToken($connection->access_token);
        } catch (MetaApiException $exception) {
            return $this->feedback($client, 'error', $exception->getMessage());
        }

        $updated = $client->metaConnection()
            ->where('access_token', $connection->getRawOriginal('access_token'))
            ->update([
                'needs_reconnect' => ! $token['valid'],
                'expires_at' => $token['expires_at'],
                'checked_at' => now(),
            ]);

        if ($updated === 0) {
            return $this->feedback($client, 'error', 'The connection changed while checking the token. Open the updated connection.');
        }

        return $token['valid']
            ? $this->feedback($client, 'success', 'Meta confirmed that the Page token is valid.')
            : $this->feedback($client, 'error', 'The token is no longer valid. Reconnect this client in Meta.');
    }

    public function destroy(Request $request, Client $client): RedirectResponse
    {
        if ($request->session()->get(ClientMetaSession::KEY.'.client_id') === $client->getKey()) {
            $request->session()->forget(ClientMetaSession::KEY);
        }

        $client->metaConnection()->delete();

        return $this->feedback($client, 'success', 'Meta accounts disconnected from this client.');
    }

    private function feedback(Client $client, string $type, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => $type, 'message' => __($message)]);

        return $this->backToManagement($client);
    }

    private function backToManagement(Client $client): RedirectResponse
    {
        return to_route('clients.show', ['client' => $client, 'tab' => 'meta'])->header('Referrer-Policy', 'no-referrer');
    }
}
