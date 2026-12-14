<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\LibraryVisitRegistration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class AdminLibraryVisitRegistrationController extends Controller
{
    public function index()
    {
        $registrations = LibraryVisitRegistration::query()
            ->orderByDesc('created_at')
            ->paginate(25);

        return view('admin.library-visit-registrations.index', compact('registrations'));
    }

    public function edit(LibraryVisitRegistration $library_visit_registration)
    {
        return view('admin.library-visit-registrations.form', ['registration' => $library_visit_registration]);
    }

    public function update(Request $request, LibraryVisitRegistration $library_visit_registration)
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
            'remove_id_document' => ['sometimes', 'boolean'],
        ]);

        $data = [
            'first_name' => $validated['first_name'],
            'middle_name' => $validated['middle_name'] ?? null,
            'last_name' => $validated['last_name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'date_of_birth' => $validated['date_of_birth'],
            'address' => $validated['address'],
            'nationality' => $validated['nationality'],
            'state_of_origin' => $validated['state_of_origin'],
        ];

        if ($request->hasFile('government_id')) {
            if ($library_visit_registration->id_document_path) {
                Storage::disk('public')->delete($library_visit_registration->id_document_path);
            }
            $data['id_document_path'] = $request->file('government_id')->store('library-visit-ids', 'public');
        } elseif ($request->boolean('remove_id_document') && $library_visit_registration->id_document_path) {
            Storage::disk('public')->delete($library_visit_registration->id_document_path);
            $data['id_document_path'] = null;
        }

        $library_visit_registration->update($data);

        return redirect()->route('admin.library-visit-registrations.index')->with('status', 'Registration updated.');
    }

    public function destroy(LibraryVisitRegistration $library_visit_registration)
    {
        if ($library_visit_registration->id_document_path) {
            Storage::disk('public')->delete($library_visit_registration->id_document_path);
        }
        $library_visit_registration->delete();

        return redirect()->route('admin.library-visit-registrations.index')->with('status', 'Registration deleted.');
    }
}
