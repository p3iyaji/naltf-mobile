<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\UpcomingEvent;

class UpcomingEventController extends Controller
{
    public function index()
    {
        $events = UpcomingEvent::query()
            ->upcoming()
            ->orderBy('event_starts_at')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->limit(50)
            ->get();

        return response()->json([
            'status' => true,
            'data' => $events,
        ]);
    }
}
