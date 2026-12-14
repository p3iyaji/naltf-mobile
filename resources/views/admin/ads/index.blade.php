@extends('admin.layout')

@section('title', 'Ads')

@section('content')
    <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-amber-700/90">Featured</p>
            <h1 class="mt-1 text-3xl font-bold tracking-tight text-stone-900">Ads</h1>
            <p class="mt-2 max-w-xl text-sm text-stone-600">
                Banners and promotional slots. Active items within their date range are returned by the API.
            </p>
        </div>
        <a href="{{ route('admin.ads.create') }}" class="inline-flex shrink-0 items-center justify-center rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2">
            New ad
        </a>
    </div>

    <div class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm ring-1 ring-stone-900/5">
        <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-stone-200 text-left text-sm">
                <thead class="bg-stone-50/90">
                    <tr>
                        <th scope="col" class="px-4 py-3 font-semibold text-stone-700 sm:px-6">Preview</th>
                        <th scope="col" class="px-4 py-3 font-semibold text-stone-700 sm:px-6">Title</th>
                        <th scope="col" class="hidden px-4 py-3 font-semibold text-stone-700 sm:table-cell sm:px-6">Active</th>
                        <th scope="col" class="hidden px-4 py-3 font-semibold text-stone-700 md:table-cell sm:px-6">Sort</th>
                        <th scope="col" class="px-4 py-3 font-semibold text-stone-700 sm:px-6"><span class="sr-only">Actions</span></th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-stone-100">
                    @forelse ($ads as $ad)
                        @php
                            $thumb = $ad->image_url
                                ? (\Illuminate\Support\Str::startsWith($ad->image_url, ['http://', 'https://']) ? $ad->image_url : asset($ad->image_url))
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
                            <td class="px-4 py-3 font-medium text-stone-900 sm:px-6">{{ $ad->title }}</td>
                            <td class="hidden px-4 py-3 sm:table-cell sm:px-6">
                                @if ($ad->is_active)
                                    <span class="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-600/20">Yes</span>
                                @else
                                    <span class="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600 ring-1 ring-stone-500/15">No</span>
                                @endif
                            </td>
                            <td class="hidden px-4 py-3 text-stone-600 md:table-cell sm:px-6">{{ $ad->sort_order }}</td>
                            <td class="whitespace-nowrap px-4 py-3 sm:px-6">
                                <div class="flex flex-wrap items-center gap-2">
                                    <a href="{{ route('admin.ads.edit', $ad) }}" class="inline-flex items-center rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 shadow-sm transition hover:bg-stone-50">Edit</a>
                                    <form action="{{ route('admin.ads.destroy', $ad) }}" method="post" class="inline" onsubmit="return confirm('Delete this ad?');">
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
                                <p class="text-sm font-medium text-stone-900">No ads yet</p>
                                <p class="mt-1 text-sm text-stone-500">Create your first promotional slot for the app.</p>
                                <a href="{{ route('admin.ads.create') }}" class="mt-4 inline-flex items-center justify-center rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-amber-700">New ad</a>
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
@endsection
