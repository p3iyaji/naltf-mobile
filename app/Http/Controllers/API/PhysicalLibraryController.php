<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class PhysicalLibraryController extends Controller
{
    public function items(Request $request): JsonResponse
    {
        $page = max((int) $request->query('_page', 1), 1);
        $perPage = max(min((int) $request->query('_per_page', 30), 200), 1);
        $externalId = trim((string) $request->query('external_id', ''));

        $base = rtrim((string) env('PHYSICAL_LIBRARY_BASE', 'http://197.234.48.242:4000'), '/');
        $url = "{$base}/api/v1/public/items";

        $query = [
            '_page' => $page,
            '_per_page' => $perPage,
        ];
        if ($externalId !== '') {
            $query['external_id'] = $externalId;
        }

        try {
            $res = Http::timeout(20)
                ->acceptJson()
                ->withHeaders(['x-koha-embed' => 'biblio'])
                ->get($url, $query);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => false,
                'message' => 'Could not reach physical library catalog.',
            ], 502);
        }

        if (! $res->ok()) {
            return response()->json([
                'status' => false,
                'message' => 'Physical library catalog request failed.',
                'upstream_status' => $res->status(),
            ], 502);
        }

        $json = $res->json();

        return response()->json(is_array($json) ? $json : []);
    }
}

