<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="h-full scroll-smooth">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'Admin') — {{ config('app.name') }}</title>
    @vite(['resources/css/app.css'])
    @stack('styles')
</head>
<body class="min-h-full bg-stone-100 font-sans text-stone-900 antialiased">
    <header class="sticky top-0 z-30 border-b border-stone-200/90 bg-white/90 shadow-sm backdrop-blur-md">
        <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <nav class="flex flex-wrap items-center gap-1 text-sm font-medium">
                <a href="{{ route('admin.dashboard') }}" class="rounded-lg px-3 py-2 text-stone-700 transition hover:bg-stone-100 hover:text-stone-900">Dashboard</a>
                <a href="{{ route('admin.ads.index') }}" class="rounded-lg px-3 py-2 text-stone-700 transition hover:bg-stone-100 hover:text-stone-900">Ads</a>
                <a href="{{ route('admin.events.index') }}" class="rounded-lg px-3 py-2 text-stone-700 transition hover:bg-stone-100 hover:text-stone-900">Events</a>
                <a href="{{ route('admin.library-visit-registrations.index') }}" class="rounded-lg px-3 py-2 text-stone-700 transition hover:bg-stone-100 hover:text-stone-900">Library visits</a>
            </nav>
            <form action="{{ route('admin.logout') }}" method="post" class="m-0">
                @csrf
                <button type="submit" class="inline-flex items-center rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-700 shadow-sm transition hover:border-stone-300 hover:bg-stone-50">
                    Log out
                </button>
            </form>
        </div>
    </header>

    <main class="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        @if (session('status'))
            <div class="mb-8 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 shadow-sm" role="status">
                {{ session('status') }}
            </div>
        @endif
        @yield('content')
    </main>
    @stack('scripts')
</body>
</html>
