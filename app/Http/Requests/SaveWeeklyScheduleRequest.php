<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SaveWeeklyScheduleRequest extends FormRequest
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'days' => ['required', 'array', 'list', 'size:7'],
            'days.*' => ['required', 'array:enabled,times'],
            'days.*.enabled' => ['required', 'boolean'],
            'days.*.times' => ['present', 'array', 'list', 'max:22'],
            'days.*.times.*' => ['required', 'date_format:H:i'],
        ];
    }
}
