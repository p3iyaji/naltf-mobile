@extends('admin.layout')

@section('title', 'Physical library visits')

@section('content')
    <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-indigo-700/90">Mobile app</p>
            <h1 class="mt-1 text-3xl font-bold tracking-tight text-stone-900">Physical library registrations</h1>
            <p class="mt-2 max-w-xl text-sm text-stone-600">
                Submissions from the “Visit the library” screen in the app. Edit details or remove test entries.
            </p>
        </div>
    </div>

    <div class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm ring-1 ring-stone-900/5">
        <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-stone-200 text-left text-sm">
                <thead class="bg-stone-50/90">
                    <tr>
                        <th scope="col" class="px-4 py-3 font-semibold text-stone-700 sm:px-6">Name</th>
                        <th scope="col" class="hidden px-4 py-3 font-semibold text-stone-700 sm:table-cell sm:px-6">Email</th>
                        <th scope="col" class="hidden px-4 py-3 font-semibold text-stone-700 md:table-cell sm:px-6">Phone</th>
                        <th scope="col" class="px-4 py-3 font-semibold text-stone-700 sm:px-6">Submitted</th>
                        <th scope="col" class="px-4 py-3 font-semibold text-stone-700 sm:px-6"><span class="sr-only">Actions</span></th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-stone-100">
                    @forelse ($registrations as $row)
                        <tr class="transition hover:bg-stone-50/80">
                            <td class="px-4 py-3 sm:px-6">
                                <span class="font-medium text-stone-900">{{ $row->first_name }} {{ $row->last_name }}</span>
                                @if ($row->id_document_path)
                                    <span class="ml-2 inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800 ring-1 ring-indigo-600/20">ID on file</span>
                                @endif
                            </td>
                            <td class="hidden px-4 py-3 text-stone-600 sm:table-cell sm:px-6">{{ $row->email }}</td>
                            <td class="hidden px-4 py-3 text-stone-600 md:table-cell sm:px-6">{{ $row->phone }}</td>
                            <td class="whitespace-nowrap px-4 py-3 text-stone-500 sm:px-6">{{ $row->created_at?->format('M j, Y g:i a') }}</td>
                            <td class="whitespace-nowrap px-4 py-3 sm:px-6">
                                <div class="flex flex-wrap items-center gap-2">
                                    <a href="{{ route('admin.library-visit-registrations.edit', $row) }}" class="inline-flex items-center rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 shadow-sm transition hover:bg-stone-50">Edit</a>
                                    <form action="{{ route('admin.library-visit-registrations.destroy', $row) }}" method="post" class="inline" onsubmit="return confirm('Delete this registration?');">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="inline-flex items-center rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 transition hover:bg-red-100">Delete</button>
                                    </form>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="5" class="px-6 py-16 text-center">
                                <p class="text-sm font-medium text-stone-900">No registrations yet</p>
                                <p class="mt-1 text-sm text-stone-500">They will appear when users submit the form in the mobile app.</p>
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
        @if ($registrations->hasPages())
            <div class="border-t border-stone-200 bg-stone-50/50 px-4 py-3 sm:px-6">
                {{ $registrations->links() }}
            </div>
        @endif
    </div>
@endsection
