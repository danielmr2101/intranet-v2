<?php

namespace App\Domains\Comunicacion\Requests;

use App\Domains\Comunicacion\Models\ChatChannel;
use Illuminate\Foundation\Http\FormRequest;

class SendChatMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var ChatChannel|null $channel */
        $channel = $this->route('channel');

        return $channel !== null && ($this->user()?->can('sendMessage', $channel) ?? false);
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'body' => ['required', 'string', 'max:2000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'body.required' => 'Escribe un mensaje antes de enviar.',
            'body.max' => 'El mensaje no debe superar 2000 caracteres.',
        ];
    }
}
