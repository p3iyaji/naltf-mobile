@extends('admin.layout')

@section('title', 'Dashboard')

@section('content')
    <div class="mb-10">
        <p class="text-xs font-semibold uppercase tracking-wider text-amber-700/90">Mobile app</p>
        <h1 class="mt-1 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">Content dashboard</h1>
        <p class="mt-3 max-w-2xl text-base leading-relaxed text-stone-600">
            Manage featured ads and upcoming events shown on the home screen in the NALTF mobile app.
        </p>
    </div>

    <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {{-- Ads card --}}
        <a href="{{ route('admin.ads.index') }}" class="group relative overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-8 shadow-sm ring-1 ring-stone-900/5 transition hover:border-amber-200/80 hover:shadow-md hover:ring-amber-900/5">
            <div class="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-amber-100/80 blur-2xl transition group-hover:bg-amber-200/60" aria-hidden="true"></div>
            <div class="relative flex flex-col gap-6">
                <div class="flex items-start justify-between gap-4">
                    <span class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-800 ring-1 ring-amber-200/60">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M10.34 3.866 1.69 8.565a1.125 1.125 0 0 0 0 1.87l8.65 4.7a1.125 1.125 0 0 0 1.69-.87v-4.7a1.125 1.125 0 0 1 2.25 0v4.7a1.125 1.125 0 0 0 1.69.87l8.65-4.7a1.125 1.125 0 0 0 0-1.87l-8.65-4.7a1.125 1.125 0 0 0-1.69.87v4.7a1.125 1.125 0 0 1-2.25 0v-4.7a1.125 1.125 0 0 0-1.69-.87Z" />
                        </svg>
                    </span>
                    <span class="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-600">Ads</span>
                </div>
                <div>
                    <p class="tabular-nums text-4xl font-bold tracking-tight text-stone-900">{{ $adsCount }}</p>
                    <p class="mt-1 text-sm text-stone-500">Promotional banners & featured slots</p>
                </div>
                <span class="inline-flex items-center gap-1 text-sm font-semibold text-amber-800 group-hover:text-amber-900">
                    Manage ads
                    <svg class="h-4 w-4 transition group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                    </svg>
                </span>
            </div>
        </a>

        {{-- Events card --}}
        <a href="{{ route('admin.events.index') }}" class="group relative overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-8 shadow-sm ring-1 ring-stone-900/5 transition hover:border-teal-200/80 hover:shadow-md hover:ring-teal-900/5">
            <div class="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-teal-100/80 blur-2xl transition group-hover:bg-teal-200/60" aria-hidden="true"></div>
            <div class="relative flex flex-col gap-6">
                <div class="flex items-start justify-between gap-4">
                    <span class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-teal-800 ring-1 ring-teal-200/60">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5a2.25 2.25 0 0 0 2.25-2.25m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5a2.25 2.25 0 0 1 2.25 2.25v7.5" />
                        </svg>
                    </span>
                    <span class="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-600">Events</span>
                </div>
                <div>
                    <p class="tabular-nums text-4xl font-bold tracking-tight text-stone-900">{{ $eventsCount }}</p>
                    <p class="mt-1 text-sm text-stone-500">Upcoming events in the app carousel</p>
                </div>
                <span class="inline-flex items-center gap-1 text-sm font-semibold text-teal-800 group-hover:text-teal-900">
                    Manage events
                    <svg class="h-4 w-4 transition group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                    </svg>
                </span>
            </div>
        </a>

        {{-- Physical library visit registrations --}}
        <a href="{{ route('admin.library-visit-registrations.index') }}" class="group relative overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-8 shadow-sm ring-1 ring-stone-900/5 transition hover:border-indigo-200/80 hover:shadow-md hover:ring-indigo-900/5 sm:col-span-2 lg:col-span-1">
            <div class="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-indigo-100/80 blur-2xl transition group-hover:bg-indigo-200/60" aria-hidden="true"></div>
            <div class="relative flex flex-col gap-6">
                <div class="flex items-start justify-between gap-4">
                    <span class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-800 ring-1 ring-indigo-200/60">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.051.148-2.983.402m14.583 5.752a8.967 8.967 0 0 0-.769-3.09m4.923 6.244a8.967 8.967 0 0 0-.769 3.09m0 5.754a8.967 8.967 0 0 0 .769 3.09m-4.923 6.244a8.967 8.967 0 0 0 .769-3.09m-14.583 0a8.967 8.967 0 0 0 .769 3.09m4.923-6.244a8.967 8.967 0 0 0-.769-3.09M15 12a3 3 0 11-6 0 3 3 0 016 0Z" />
                        </svg>
                    </span>
                    <span class="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-600">Visits</span>
                </div>
                <div>
                    <p class="tabular-nums text-4xl font-bold tracking-tight text-stone-900">{{ $libraryVisitRegistrationsCount }}</p>
                    <p class="mt-1 text-sm text-stone-500">Physical library registration forms</p>
                </div>
                <span class="inline-flex items-center gap-1 text-sm font-semibold text-indigo-800 group-hover:text-indigo-900">
                    Manage registrations
                    <svg class="h-4 w-4 transition group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                    </svg>
                </span>
            </div>
        </a>
    </div>

    <div class="mt-12 rounded-2xl border border-stone-200/90 bg-stone-50/80 p-6 shadow-inner ring-1 ring-stone-900/5">
        <h2 class="text-sm font-semibold text-stone-800">Public API</h2>
        <p class="mt-2 text-sm text-stone-600">The mobile app loads content from these endpoints:</p>
        <ul class="mt-4 space-y-2 font-mono text-xs text-stone-700 sm:text-sm">
            <li class="flex flex-wrap items-center gap-2">
                <span class="shrink-0 rounded bg-white px-2 py-0.5 font-semibold text-amber-800 ring-1 ring-stone-200">GET</span>
                <code class="break-all rounded-lg bg-white px-2 py-1 ring-1 ring-stone-200">{{ url('/api/v1/ads') }}</code>
            </li>
            <li class="flex flex-wrap items-center gap-2">
                <span class="shrink-0 rounded bg-white px-2 py-0.5 font-semibold text-teal-800 ring-1 ring-stone-200">GET</span>
                <code class="break-all rounded-lg bg-white px-2 py-1 ring-1 ring-stone-200">{{ url('/api/v1/upcoming-events') }}</code>
            </li>
            <li class="flex flex-wrap items-center gap-2">
                <span class="shrink-0 rounded bg-white px-2 py-0.5 font-semibold text-indigo-800 ring-1 ring-stone-200">POST</span>
                <code class="break-all rounded-lg bg-white px-2 py-1 ring-1 ring-stone-200">{{ url('/api/v1/library-visit-registrations') }}</code>
                <span class="text-xs text-stone-500">(mobile visit form)</span>
            </li>
        </ul>
        <p class="mt-5 border-t border-stone-200/80 pt-5 text-xs leading-relaxed text-stone-500">
            Image uploads are stored under <code class="rounded bg-white px-1 py-0.5 text-stone-700 ring-1 ring-stone-200">storage/app/public</code>.
            Ensure the public link exists: <code class="rounded bg-white px-1 py-0.5 text-stone-700 ring-1 ring-stone-200">php artisan storage:link</code>
        </p>
    </div>
@endsection
