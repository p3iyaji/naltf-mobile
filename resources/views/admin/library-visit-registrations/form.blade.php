@extends('admin.layout')

@section('title', 'Edit registration')

@section('content')
    <div class="mb-8">
        <a href="{{ route('admin.library-visit-registrations.index') }}" class="text-sm font-medium text-stone-600 hover:text-stone-900">← Back to list</a>
        <h1 class="mt-4 text-3xl font-bold tracking-tight text-stone-900">Edit registration</h1>
        <p class="mt-2 text-sm text-stone-600">Submitted {{ $registration->created_at?->format('M j, Y g:i a') }}</p>
    </div>

    <form action="{{ route('admin.library-visit-registrations.update', $registration) }}" method="post" enctype="multipart/form-data" class="max-w-2xl space-y-6">
        @csrf
        @method('PUT')

        <div class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm ring-1 ring-stone-900/5">
            <div class="grid gap-4 sm:grid-cols-2">
                <div>
                    <label for="first_name" class="block text-sm font-medium text-stone-700">First name</label>
                    <input type="text" name="first_name" id="first_name" value="{{ old('first_name', $registration->first_name) }}" required class="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500">
                    @error('first_name')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
                </div>
                <div>
                    <label for="middle_name" class="block text-sm font-medium text-stone-700">Middle name</label>
                    <input type="text" name="middle_name" id="middle_name" value="{{ old('middle_name', $registration->middle_name) }}" class="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500">
                </div>
                <div>
                    <label for="last_name" class="block text-sm font-medium text-stone-700">Last name</label>
                    <input type="text" name="last_name" id="last_name" value="{{ old('last_name', $registration->last_name) }}" required class="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500">
                    @error('last_name')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
                </div>
                <div>
                    <label for="email" class="block text-sm font-medium text-stone-700">Email</label>
                    <input type="email" name="email" id="email" value="{{ old('email', $registration->email) }}" required class="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500">
                    @error('email')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
                </div>
                <div>
                    <label for="phone" class="block text-sm font-medium text-stone-700">Phone</label>
                    <input type="text" name="phone" id="phone" value="{{ old('phone', $registration->phone) }}" required class="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500">
                </div>
                <div>
                    <label for="date_of_birth" class="block text-sm font-medium text-stone-700">Date of birth</label>
                    <input type="date" name="date_of_birth" id="date_of_birth" value="{{ old('date_of_birth', $registration->date_of_birth?->format('Y-m-d')) }}" required class="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500">
                </div>
            </div>

            <div class="mt-4">
                <label for="address" class="block text-sm font-medium text-stone-700">Address</label>
                <textarea name="address" id="address" rows="3" required class="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500">{{ old('address', $registration->address) }}</textarea>
            </div>

            <div class="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                    <label for="nationality" class="block text-sm font-medium text-stone-700">Nationality</label>
                    <input type="text" name="nationality" id="nationality" value="{{ old('nationality', $registration->nationality) }}" required class="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500">
                </div>
                <div>
                    <label for="state_of_origin" class="block text-sm font-medium text-stone-700">State of origin</label>
                    <input type="text" name="state_of_origin" id="state_of_origin" value="{{ old('state_of_origin', $registration->state_of_origin) }}" required class="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500">
                </div>
            </div>

            <div class="mt-6 border-t border-stone-200 pt-6">
                <p class="text-sm font-medium text-stone-700">Government-issued ID</p>
                @if ($registration->id_document_path)
                    <p class="mt-2 text-sm text-stone-600">
                        <a href="{{ \Illuminate\Support\Facades\Storage::disk('public')->url($registration->id_document_path) }}" target="_blank" rel="noopener" class="font-medium text-indigo-700 hover:text-indigo-900">View current file</a>
                    </p>
                    <label class="mt-3 flex items-center gap-2 text-sm text-stone-700">
                        <input type="checkbox" name="remove_id_document" value="1" class="rounded border-stone-300 text-amber-600 focus:ring-amber-500">
                        Remove ID file
                    </label>
                @endif
                <div class="mt-3">
                    <label for="government_id" class="block text-sm text-stone-600">{{ $registration->id_document_path ? 'Replace with new file' : 'Upload file' }}</label>
                    <input type="file" name="government_id" id="government_id" accept=".jpg,.jpeg,.png,.pdf,image/*,application/pdf" class="mt-1 block w-full text-sm text-stone-600">
                </div>
            </div>
        </div>

        <div class="flex flex-wrap gap-3">
            <button type="submit" class="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700">Save changes</button>
            <a href="{{ route('admin.library-visit-registrations.index') }}" class="inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 shadow-sm hover:bg-stone-50">Cancel</a>
        </div>
    </form>
@endsection
