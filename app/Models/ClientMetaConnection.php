<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $access_token
 * @property string|null $instagram_user_access_token
 * @property Carbon|null $expires_at
 * @property Carbon $checked_at
 * @property bool $needs_reconnect
 */
#[Fillable([
    'facebook_page_id', 'facebook_page_name', 'instagram_account_id', 'instagram_username',
    'access_token', 'instagram_user_access_token', 'expires_at', 'checked_at', 'needs_reconnect',
])]
#[Hidden(['access_token', 'instagram_user_access_token'])]
class ClientMetaConnection extends Model
{
    /** @return BelongsTo<Client, $this> */
    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function requiresReconnect(): bool
    {
        return $this->needs_reconnect || ($this->expires_at?->isPast() ?? false);
    }

    /** @param Builder<ClientMetaConnection> $query */
    #[Scope]
    protected function connected(Builder $query): void
    {
        $query->where('needs_reconnect', false)
            ->where(fn (Builder $query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', now()));
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'access_token' => 'encrypted',
            'instagram_user_access_token' => 'encrypted',
            'expires_at' => 'datetime',
            'checked_at' => 'datetime',
            'needs_reconnect' => 'boolean',
        ];
    }
}
