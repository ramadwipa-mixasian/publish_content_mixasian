<?php

namespace App\Http\Requests;

use App\Models\ClientContentItem;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Validator;

class StoreClientContentRequest extends FormRequest
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        $existing = $this->route('contentItem');
        $requiresMedia = ! $existing instanceof ClientContentItem || $existing->format !== $this->input('format');

        return [
            'title' => ['required', 'string', 'max:120'],
            'format' => ['required', 'in:feed,reels,story'],
            'platforms' => ['required', 'array', 'list', 'max:2'],
            'platforms.*' => ['required', 'distinct', 'in:facebook,instagram'],
            'caption' => ['exclude_if:format,story', 'nullable', 'string', 'max:2200'],
            'link_label' => ['exclude_unless:format,story', 'nullable', 'string', 'max:120'],
            'slot' => ['nullable', 'date_format:Y-m-d H:i'],
            'media' => [$requiresMedia ? 'required' : 'sometimes', 'array', 'list', $this->input('format') === 'feed' ? 'between:1,10' : 'size:1'],
            'remove_cover' => ['sometimes', 'boolean'],
            'media.*' => match ($this->input('format')) {
                'reels' => ['required', 'file', 'mimetypes:video/mp4', 'extensions:mp4', 'max:49152'],
                'story' => ['required', 'file', 'mimetypes:image/jpeg,image/png,image/webp,video/mp4', 'extensions:jpg,jpeg,png,webp,mp4', 'max:49152'],
                default => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'extensions:jpg,jpeg,png,webp', 'max:8192'],
            },
            'cover' => ['exclude_unless:format,reels', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'extensions:jpg,jpeg,png,webp', 'max:8192'],
        ];
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return ['media.*' => 'media file', 'platforms.*' => 'publishing platform'];
    }

    /** @return list<Closure(Validator): void> */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $files = $this->file('media');
                $cover = $this->file('cover');
                $total = $cover instanceof UploadedFile && $cover->isValid() ? (int) $cover->getSize() : 0;

                foreach (is_array($files) ? $files : [] as $file) {
                    if (! $file->isValid()) {
                        continue;
                    }

                    $total += (int) $file->getSize();
                    if ($this->input('format') === 'story' && in_array($file->getMimeType(), ['image/jpeg', 'image/png', 'image/webp'], true) && $file->getSize() > 8 * 1024 * 1024) {
                        $validator->errors()->add('media', 'A Story photo must be 8 MB or smaller.');
                    }
                }

                if ($total > 48 * 1024 * 1024) {
                    $validator->errors()->add('media', 'The total upload must be 48 MB or smaller.');
                }
            },
        ];
    }
}
