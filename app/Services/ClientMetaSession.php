<?php

namespace App\Services;

use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;

/**
 * @phpstan-import-type PagePair from MetaGraph
 */
class ClientMetaSession
{
    public const KEY = 'client_meta_oauth';

    /** @return array{client_id: int, state: ?string, choices: ?string}|null */
    public function flow(Request $request): ?array
    {
        $flow = $request->session()->get(self::KEY);

        if (! is_array($flow) || ($flow['user_id'] ?? null) !== $request->user()->getAuthIdentifier()) {
            return null;
        }

        $clientId = $flow['client_id'] ?? null;
        $expiresAt = $flow['expires_at'] ?? null;

        if (! is_int($clientId) || ! is_int($expiresAt) || $expiresAt <= now()->timestamp) {
            return null;
        }

        $state = $flow['state'] ?? null;
        $choices = $flow['choices'] ?? null;

        return [
            'client_id' => $clientId,
            'state' => is_string($state) ? $state : null,
            'choices' => is_string($choices) ? $choices : null,
        ];
    }

    /** @return list<PagePair>|null */
    public function selection(Request $request, Client $client): ?array
    {
        $flow = $this->flow($request);

        if ($flow === null || $flow['client_id'] !== $client->getKey() || $flow['choices'] === null) {
            return null;
        }

        return Crypt::decrypt($flow['choices']);
    }
}
