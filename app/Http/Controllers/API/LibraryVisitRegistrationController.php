<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\LibraryVisitRegistration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LibraryVisitRegistrationController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'first_name' => ['required', 'string', 'max:120'],
            'middle_name' => ['nullable', 'string', 'max:120'],
            'last_name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'max:40'],
            'date_of_birth' => ['required', 'date'],
            'address' => ['required', 'string', 'max:2000'],
            'nationality' => ['required', 'string', 'max:120'],
            'state_of_origin' => ['required', 'string', 'max:120'],
            'government_id' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:10240'],
        ]);

        $path = null;
        if ($request->hasFile('government_id')) {
            $path = $request->file('government_id')->store('library-visit-ids', 'public');
        }

        $row = LibraryVisitRegistration::create([
            'first_name' => $validated['first_name'],
            'middle_name' => $validated['middle_name'] ?? null,
            'last_name' => $validated['last_name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'date_of_birth' => $validated['date_of_birth'],
            'address' => $validated['address'],
            'nationality' => $validated['nationality'],
            'state_of_origin' => $validated['state_of_origin'],
            'id_document_path' => $path,
        ]);

        $registrationNumber = $row->formattedRegistrationNumber();

        return response()->json([
            'success' => true,
            'message' => 'Registration received. We will contact you about your visit.',
            'data' => [
                'id' => $row->id,
                'registration_number' => $registrationNumber,
                'next_steps' => [
                    'Keep this registration number handy — quote it if library staff call or when you arrive.',
                    'Watch your email and phone for confirmation and visit details from the library team.',
                    'Bring a valid government-issued ID when you visit.',
                ],
            ],
        ], 201);
    }
}
