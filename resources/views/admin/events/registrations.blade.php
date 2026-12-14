@extends('admin.layout')

@section('title', 'Registrations — '.$event->title)

@section('content')
    <div class="mb-8">
        <a href="{{ route('admin.events.index') }}" class="text-sm font-medium text-amber-800 hover:text-amber-900">← Back to events</a>
        <h1 class="mt-3 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">Registrations</h1>
        <p class="mt-2 text-base text-stone-600">{{ $event->title }}</p>
        <p class="mt-1 text-sm text-stone-500">Starts {{ $event->event_starts_at?->format('M j, Y g:i A') }}</p>
    </div>

    <div class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm ring-1 ring-stone-900/5">
        <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-stone-200 text-left text-sm">
                <thead class="bg-stone-50/90">
                    <tr>
                        <th class="px-4 py-3 font-semibold text-stone-700 sm:px-6">Name</th>
                        <th class="px-4 py-3 font-semibold text-stone-700 sm:px-6">Email</th>
                        <th class="hidden px-4 py-3 font-semibold text-stone-700 md:table-cell sm:px-6">Phone</th>
                        <th class="hidden px-4 py-3 font-semibold text-stone-700 lg:table-cell sm:px-6">Registered</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-stone-100">
                    @forelse ($registrations as $row)
                        <tr class="hover:bg-stone-50/80">
                            <td class="px-4 py-3 text-stone-900 sm:px-6">{{ $row->name ?? '—' }}</td>
                            <td class="px-4 py-3 text-stone-800 sm:px-6">{{ $row->email }}</td>
                            <td class="hidden px-4 py-3 text-stone-600 md:table-cell sm:px-6">{{ $row->phone ?? '—' }}</td>
                            <td class="hidden whitespace-nowrap px-4 py-3 text-stone-500 lg:table-cell sm:px-6">{{ $row->created_at?->format('Y-m-d H:i') }}</td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="4" class="px-6 py-12 text-center text-sm text-stone-500">No registrations yet.</td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

    @if ($registrations->hasPages())
        <div class="mt-6">
            {{ $registrations->links() }}
        </div>
    @endif
@endsection
