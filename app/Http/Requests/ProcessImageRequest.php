<?php

namespace App\Http\Requests;

use App\Enums\ActionType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum;

class ProcessImageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'action_type' => ['required', new Enum(ActionType::class)],
        ];
    }

    public function messages(): array
    {
        return [
            'action_type.required' => 'Please select a transformation action.',
            'action_type.*' => 'Invalid action type selected.',
        ];
    }
}
