@extends('admin.layout')

@section('title', 'Upcoming events')

@section('content')
    <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-teal-700/90">Calendar</p>
            <h1 class="mt-1 text-3xl font-bold tracking-tight text-stone-900">Upcoming events</h1>
            <p class="mt-2 max-w-xl text-sm text-stone-600">
                Events appear in the app when active and not yet ended.
            </p>
        </div>
        <a href="{{ route('admin.events.create') }}" class="inline-flex shrink-0 items-center justify-center rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2">
            New event
        </a>
    </div>

    <div class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm ring-1 ring-stone-900/5">
        <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-stone-200 text-left text-sm">
                <thead class="bg-stone-50/90">
                    <tr>
                        <th scope="col" class="px-4 py-3 font-semibold text-stone-700 sm:px-6">Preview</th>
                        <th scope="col" class="px-4 py-3 font-semibold text-stone-700 sm:px-6">Title</th>
                        <th scope="col" class="hidden px-4 py-3 font-semibold text-stone-700 sm:table-cell sm:px-6">Starts</th>
                        <th scope="col" class="hidden px-4 py-3 font-semibold text-stone-700 md:table-cell sm:px-6">Active</th>
                        <th scope="col" class="hidden px-4 py-3 font-semibold text-stone-700 lg:table-cell sm:px-6">Sign-ups</th>
                        <th scope="col" class="px-4 py-3 font-semibold text-stone-700 sm:px-6"><span class="sr-only">Actions</span></th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-stone-100">
                    @forelse ($events as $event)
                        @php
                            $thumb = $event->image_url
                                ? (\Illuminate\Support\Str::startsWith($event->image_url, ['http://', 'https://']) ? $event->image_url : asset($event->image_url))
                                : null;
                        @endphp
                        <tr class="transition hover:bg-stone-50/80">
                            <td class="whitespace-nowrap px-4 py-3 sm:px-6">
                                @if ($thumb)
                                    <img src="{{ $thumb }}" alt="" class="h-12 w-12 rounded-lg object-cover ring-1 ring-stone-200" width="48" height="48" loading="lazy">
                                @else
                                    <span class="flex h-12 w-12 items-center justify-center rounded-lg bg-stone-100 text-xs font-medium text-stone-400 ring-1 ring-stone-200">—</span>
                                @endif
                            </td>
                            <td class="px-4 py-3 font-medium text-stone-900 sm:px-6">{{ $event->title }}</td>
                            <td class="hidden whitespace-nowrap px-4 py-3 text-stone-600 sm:table-cell sm:px-6">{{ $event->event_starts_at?->format('Y-m-d H:i') }}</td>
                            <td class="hidden px-4 py-3 md:table-cell sm:px-6">
                                @if ($event->is_active)
                                    <span class="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-600/20">Yes</span>
                                @else
                                    <span class="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600 ring-1 ring-stone-500/15">No</span>
                                @endif
                            </td>
                            <td class="hidden px-4 py-3 lg:table-cell sm:px-6">
                                <a href="{{ route('admin.events.registrations', $event) }}" class="font-medium text-teal-800 hover:text-teal-900">
                                    {{ $event->registrations_count }}
                                </a>
                            </td>
                            <td class="whitespace-nowrap px-4 py-3 sm:px-6">
                                <div class="flex flex-wrap items-center gap-2">
                                    <a href="{{ route('admin.events.registrations', $event) }}" class="inline-flex items-center rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-900 transition hover:bg-teal-100 lg:hidden">RSVPs</a>
                                    <a href="{{ route('admin.events.edit', $event) }}" class="inline-flex items-center rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 shadow-sm transition hover:bg-stone-50">Edit</a>
                                    <form action="{{ route('admin.events.destroy', $event) }}" method="post" class="inline" onsubmit="return confirm('Delete this event?');">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="inline-flex items-center rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 transition hover:bg-red-100">Delete</button>
                                    </form>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="6" class="px-6 py-16 text-center">
                                <p class="text-sm font-medium text-stone-900">No events yet</p>
                                <p class="mt-1 text-sm text-stone-500">Add upcoming events for the home screen carousel.</p>
                                <a href="{{ route('admin.events.create') }}" class="mt-4 inline-flex items-center justify-center rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700">New event</a>
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
@endsection
