<?php

namespace App\Http\Requests;

use App\Enums\ToolType;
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
        $backgroundTypes = config('tools.background.background_types', []);

        return [
            'tool_type' => ['required', new Enum(ToolType::class)],
            'metadata' => ['sometimes', 'nullable', 'array'],
            'metadata.background_type' => [
                'sometimes',
                'nullable',
                'string',
                'in:'.implode(',', $backgroundTypes),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'tool_type.required' => 'Please select a tool.',
            'tool_type.*' => 'Invalid tool type selected.',
            'metadata.background_type.*' => 'Invalid background type selected.',
        ];
    }
}
