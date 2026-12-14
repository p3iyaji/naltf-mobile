<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Ad;

class AdController extends Controller
{
    public function index()
    {
        $ads = Ad::query()
            ->activeNow()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return response()->json([
            'status' => true,
            'data' => $ads,
        ]);
    }
}
