<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'user_id', 'request_id', 'image_url', 'caption', 'facebook_page_id', 'instagram_account_id',
    'facebook_status', 'instagram_status', 'facebook_post_id', 'instagram_post_id',
])]
#[Hidden(['image_url'])]
class ClientMetaPhotoPublication extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['image_url' => 'encrypted'];
    }
}
