<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class WhatsAppService
{
    public function sendTemplate(string $to, string $templateName, string $language = 'id')
    {
        $response = Http::withToken(config('services.whatsapp.token'))
            ->post(
                'https://graph.facebook.com/v25.0/'
                . config('services.whatsapp.phone_number_id')
                . '/messages',
                [
                    'messaging_product' => 'whatsapp',
                    'to' => $to,
                    'type' => 'template',
                    'template' => [
                        'name' => $templateName,
                        'language' => [
                            'code' => $language,
                        ],
                    ],
                ]
            );

        return $response->json();
    }
}
