<?php

namespace App\Support;

use App\Services\NassLibraryService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

final class ApiUserFromToken
{
    /**
     * @return array<string, mixed>|null
     */
    public static function resolve(Request $request, NassLibraryService $nass): ?array
    {
        $token = $request->bearerToken();
        if (! $token) {
            return null;
        }

        $cached = Cache::get('user_'.md5($token));
        if (is_array($cached) && $cached !== []) {
            return $cached;
        }

        $response = $nass->getProfile($token);
        if (! isset($response['success']) || ! $response['success']) {
            return null;
        }

        $data = $response['data'] ?? null;

        return is_array($data) ? $data : null;
    }

    public static function normalizeEmail(?string $email): ?string
    {
        if ($email === null || $email === '') {
            return null;
        }

        return strtolower(trim($email));
    }
}
