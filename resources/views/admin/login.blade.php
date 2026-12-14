<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="h-full scroll-smooth">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="color-scheme" content="light">
    <meta name="theme-color" content="#fafaf9">
    <title>Admin login — {{ config('app.name') }}</title>
    @vite(['resources/css/app.css'])
</head>
<body class="min-h-dvh min-h-[100svh] overflow-x-hidden overflow-y-auto bg-gradient-to-br from-stone-100 via-amber-50/40 to-stone-100 font-sans antialiased text-stone-900">
    {{-- Outer shell: safe areas + room to scroll when the keyboard opens on phones --}}
    <div
        class="flex min-h-dvh min-h-[100svh] w-full flex-col items-center justify-center px-4 py-6 sm:px-6 sm:py-12"
        style="padding-top: max(1.25rem, env(safe-area-inset-top, 0px)); padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px)); padding-left: max(1rem, env(safe-area-inset-left, 0px)); padding-right: max(1rem, env(safe-area-inset-right, 0px));"
    >
        <div class="w-full max-w-md shrink-0 rounded-2xl border border-stone-200/90 bg-white/95 p-6 shadow-xl shadow-stone-900/5 ring-1 ring-stone-900/5 backdrop-blur-sm sm:p-8">
            <div class="mb-6 text-center sm:mb-8">
                <p class="text-xs font-semibold uppercase tracking-wider text-amber-800/80">Admin</p>
                <h1 class="mt-1 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">Sign in</h1>
                <p class="mt-1.5 text-sm leading-snug text-stone-500">Content dashboard access</p>
            </div>

            <form method="post" action="{{ route('admin.login') }}" class="space-y-5 sm:space-y-6" autocomplete="on">
                @csrf
                <div>
                    <label for="email" class="mb-1.5 block text-sm font-medium text-stone-700">Email</label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value="{{ old('email') }}"
                        required
                        autofocus
                        autocomplete="username"
                        inputmode="email"
                        enterkeyhint="next"
                        class="block w-full min-h-12 rounded-xl border-stone-300 px-4 text-base shadow-sm placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 sm:min-h-0 sm:text-sm"
                    >
                    @error('email')
                        <p class="mt-2 text-sm leading-snug text-red-600" role="alert">{{ $message }}</p>
                    @enderror
                </div>

                <div>
                    <label for="password" class="mb-1.5 block text-sm font-medium text-stone-700">Password</label>
                    <input
                        id="password"
                        type="password"
                        name="password"
                        required
                        autocomplete="current-password"
                        enterkeyhint="go"
                        class="block w-full min-h-12 rounded-xl border-stone-300 px-4 text-base shadow-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 sm:min-h-0 sm:text-sm"
                    >
                </div>

                <label class="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-transparent px-1 py-1 text-base text-stone-600 transition hover:border-stone-200 hover:bg-stone-50 sm:min-h-0 sm:text-sm">
                    <input
                        type="checkbox"
                        name="remember"
                        value="1"
                        class="h-5 w-5 shrink-0 rounded border-stone-300 text-amber-600 focus:ring-amber-500 focus:ring-offset-0 sm:h-4 sm:w-4"
                    >
                    <span class="select-none leading-snug">Remember me</span>
                </label>

                <button
                    type="submit"
                    class="flex min-h-[3rem] w-full touch-manipulation items-center justify-center rounded-xl bg-amber-600 px-4 text-base font-semibold text-white shadow-sm transition active:bg-amber-800 hover:bg-amber-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 sm:min-h-11 sm:text-sm"
                >
                    Sign in
                </button>
            </form>
        </div>
    </div>
</body>
</html>
