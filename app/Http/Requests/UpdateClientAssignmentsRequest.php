<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateClientAssignmentsRequest extends FormRequest
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'client_ids' => ['sometimes', 'array', 'list'],
            'client_ids.*' => ['required', 'integer', 'distinct', 'exists:clients,id'],
        ];
    }
}
