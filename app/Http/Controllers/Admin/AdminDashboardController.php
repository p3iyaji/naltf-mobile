<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Ad;
use App\Models\LibraryVisitRegistration;
use App\Models\UpcomingEvent;

class AdminDashboardController extends Controller
{
    public function index()
    {
        return view('admin.dashboard', [
            'adsCount' => Ad::count(),
            'eventsCount' => UpcomingEvent::count(),
            'libraryVisitRegistrationsCount' => LibraryVisitRegistration::count(),
        ]);
    }
}
