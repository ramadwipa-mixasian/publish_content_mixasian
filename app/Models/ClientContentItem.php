<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $title
 * @property string $format
 * @property string $status
 * @property list<string> $platforms
 * @property ?string $caption
 * @property ?string $link_label
 * @property list<array{path: string, name: string, mime: string}> $media
 * @property array{path: string, name: string, mime: string}|null $cover
 * @property Carbon|null $proposed_at
 */
#[Fillable(['user_id', 'title', 'format', 'platforms', 'caption', 'link_label', 'media', 'cover', 'proposed_at'])]
#[Hidden(['media', 'cover'])]
class ClientContentItem extends Model
{
    public const TIMEZONE = 'Asia/Makassar';

    /** @return BelongsTo<Client, $this> */
    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    /** @return BelongsTo<User, $this> */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'platforms' => 'array',
            'media' => 'array',
            'cover' => 'array',
            'proposed_at' => 'datetime',
        ];
    }
}
