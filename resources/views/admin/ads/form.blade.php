@extends('admin.layout')

@section('title', isset($ad) && $ad->exists ? 'Edit ad' : 'New ad')

@section('content')
    @php
        $editing = $ad->exists;
    @endphp
    <div class="mb-8">
        <p class="text-xs font-semibold uppercase tracking-wider text-amber-700/90">{{ $editing ? 'Edit' : 'Create' }}</p>
        <h1 class="mt-1 text-3xl font-bold tracking-tight text-stone-900">{{ $editing ? 'Edit ad' : 'New ad' }}</h1>
    </div>

    <form method="post" action="{{ $editing ? route('admin.ads.update', $ad) : route('admin.ads.store') }}" class="max-w-xl space-y-6" enctype="multipart/form-data">
        @csrf
        @if ($editing)
            @method('PUT')
        @endif

        <div>
            <label for="title" class="block text-sm font-medium text-stone-700">Title <span class="text-red-600">*</span></label>
            <input id="title" type="text" name="title" value="{{ old('title', $ad->title) }}" required
                class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-amber-500 focus:ring-amber-500 sm:text-sm">
            @error('title')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
        </div>

        <div>
            <label for="body" class="block text-sm font-medium text-stone-700">Body / copy</label>
            <textarea id="body" name="body" rows="4"
                class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-amber-500 focus:ring-amber-500 sm:text-sm">{{ old('body', $ad->body) }}</textarea>
            @error('body')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
        </div>

        <div>
            <label for="image" class="block text-sm font-medium text-stone-700">Upload image</label>
            <input id="image" type="file" name="image" accept="image/jpeg,image/png,image/gif,image/webp"
                class="mt-1 block w-full text-sm text-stone-600 file:mr-4 file:rounded-lg file:border-0 file:bg-amber-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-amber-800 hover:file:bg-amber-100">
            @error('image')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
            <p class="mt-1 text-xs text-stone-500">JPEG, PNG, GIF or WebP, up to 5&nbsp;MB. Replaces any existing image.</p>
        </div>

        @if ($editing && $ad->image_url)
            <div class="rounded-xl border border-stone-200 bg-stone-50/80 p-4">
                <p class="text-sm font-medium text-stone-800">Current image</p>
                <img class="mt-2 max-h-40 max-w-full rounded-lg border border-stone-200 object-contain shadow-sm" src="{{ \Illuminate\Support\Str::startsWith($ad->image_url, ['http://', 'https://']) ? $ad->image_url : asset($ad->image_url) }}" alt="">
                <label class="mt-4 flex cursor-pointer items-center gap-2 text-sm text-stone-700">
                    <input type="hidden" name="remove_image" value="0">
                    <input type="checkbox" name="remove_image" value="1" class="rounded border-stone-300 text-amber-600 focus:ring-amber-500" {{ old('remove_image') ? 'checked' : '' }}>
                    Remove current image
                </label>
            </div>
        @endif

        <div>
            <label for="image_url" class="block text-sm font-medium text-stone-700">Or image URL (optional)</label>
            <input id="image_url" type="url" name="image_url" value="{{ old('image_url', $ad->image_url) }}" placeholder="https://…"
                class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-amber-500 focus:ring-amber-500 sm:text-sm">
            @error('image_url')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
            <p class="mt-1 text-xs text-stone-500">Use an external URL, or leave blank if you upload a file above.</p>
        </div>

        <div>
            <label for="link_url" class="block text-sm font-medium text-stone-700">Link URL</label>
            <input id="link_url" type="url" name="link_url" value="{{ old('link_url', $ad->link_url) }}" placeholder="https://…"
                class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-amber-500 focus:ring-amber-500 sm:text-sm">
            @error('link_url')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
        </div>

        <div>
            <label for="sort_order" class="block text-sm font-medium text-stone-700">Sort order</label>
            <input id="sort_order" type="number" name="sort_order" min="0" value="{{ old('sort_order', $ad->sort_order ?? 0) }}"
                class="mt-1 block w-32 rounded-lg border-stone-300 shadow-sm focus:border-amber-500 focus:ring-amber-500 sm:text-sm">
        </div>

        <div class="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <label class="flex cursor-pointer items-center gap-3">
                <input type="hidden" name="is_active" value="0">
                <input type="checkbox" name="is_active" value="1" class="h-4 w-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500" {{ old('is_active', $ad->is_active ?? true) ? 'checked' : '' }}>
                <span class="text-sm font-medium text-stone-800">Active</span>
            </label>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
            <div>
                <label for="starts_at" class="block text-sm font-medium text-stone-700">Starts at (optional)</label>
                <input id="starts_at" type="datetime-local" name="starts_at" value="{{ old('starts_at', $ad->starts_at ? $ad->starts_at->format('Y-m-d\TH:i') : '') }}"
                    class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-amber-500 focus:ring-amber-500 sm:text-sm">
            </div>
            <div>
                <label for="ends_at" class="block text-sm font-medium text-stone-700">Ends at (optional)</label>
                <input id="ends_at" type="datetime-local" name="ends_at" value="{{ old('ends_at', $ad->ends_at ? $ad->ends_at->format('Y-m-d\TH:i') : '') }}"
                    class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-amber-500 focus:ring-amber-500 sm:text-sm">
                @error('ends_at')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
            </div>
        </div>

        <div class="flex flex-wrap gap-3 pt-2">
            <button type="submit" class="inline-flex items-center justify-center rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2">
                {{ $editing ? 'Save changes' : 'Create ad' }}
            </button>
            <a href="{{ route('admin.ads.index') }}" class="inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-700 shadow-sm transition hover:bg-stone-50">Cancel</a>
        </div>
    </form>
@endsection
