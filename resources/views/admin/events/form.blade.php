@extends('admin.layout')

@section('title', isset($event) && $event->exists ? 'Edit event' : 'New event')

@section('content')
    @php
        $editing = $event->exists;
    @endphp
    <div class="mb-8">
        <p class="text-xs font-semibold uppercase tracking-wider text-teal-700/90">{{ $editing ? 'Edit' : 'Create' }}</p>
        <h1 class="mt-1 text-3xl font-bold tracking-tight text-stone-900">{{ $editing ? 'Edit event' : 'New event' }}</h1>
    </div>

    <form method="post" action="{{ $editing ? route('admin.events.update', $event) : route('admin.events.store') }}" class="max-w-xl space-y-6" enctype="multipart/form-data">
        @csrf
        @if ($editing)
            @method('PUT')
        @endif

        <div>
            <label for="title" class="block text-sm font-medium text-stone-700">Title <span class="text-red-600">*</span></label>
            <input id="title" type="text" name="title" value="{{ old('title', $event->title) }}" required
                class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-teal-500 focus:ring-teal-500 sm:text-sm">
            @error('title')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
        </div>

        <div>
            <label for="description" class="block text-sm font-medium text-stone-700">Description</label>
            <textarea id="description" name="description" rows="4"
                class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-teal-500 focus:ring-teal-500 sm:text-sm">{{ old('description', $event->description) }}</textarea>
        </div>

        <div>
            <label for="image" class="block text-sm font-medium text-stone-700">Upload image</label>
            <input id="image" type="file" name="image" accept="image/jpeg,image/png,image/gif,image/webp"
                class="mt-1 block w-full text-sm text-stone-600 file:mr-4 file:rounded-lg file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-teal-800 hover:file:bg-teal-100">
            @error('image')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
            <p class="mt-1 text-xs text-stone-500">JPEG, PNG, GIF or WebP, up to 5&nbsp;MB.</p>
        </div>

        @if ($editing && $event->image_url)
            <div class="rounded-xl border border-stone-200 bg-stone-50/80 p-4">
                <p class="text-sm font-medium text-stone-800">Current image</p>
                <img class="mt-2 max-h-40 max-w-full rounded-lg border border-stone-200 object-contain shadow-sm" src="{{ \Illuminate\Support\Str::startsWith($event->image_url, ['http://', 'https://']) ? $event->image_url : asset($event->image_url) }}" alt="">
                <label class="mt-4 flex cursor-pointer items-center gap-2 text-sm text-stone-700">
                    <input type="hidden" name="remove_image" value="0">
                    <input type="checkbox" name="remove_image" value="1" class="rounded border-stone-300 text-teal-600 focus:ring-teal-500" {{ old('remove_image') ? 'checked' : '' }}>
                    Remove current image
                </label>
            </div>
        @endif

        <div>
            <label for="image_url" class="block text-sm font-medium text-stone-700">Or image URL (optional)</label>
            <input id="image_url" type="url" name="image_url" value="{{ old('image_url', $event->image_url) }}" placeholder="https://…"
                class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-teal-500 focus:ring-teal-500 sm:text-sm">
            @error('image_url')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
            <p class="mt-1 text-xs text-stone-500">Use an external URL, or leave blank if you upload a file above.</p>
        </div>

        <div>
            <label for="location" class="block text-sm font-medium text-stone-700">Location</label>
            <input id="location" type="text" name="location" value="{{ old('location', $event->location) }}"
                class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-teal-500 focus:ring-teal-500 sm:text-sm">
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
            <div>
                <label for="event_starts_at" class="block text-sm font-medium text-stone-700">Starts at <span class="text-red-600">*</span></label>
                <input id="event_starts_at" type="datetime-local" name="event_starts_at" value="{{ old('event_starts_at', $event->event_starts_at ? $event->event_starts_at->format('Y-m-d\TH:i') : '') }}" required
                    class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-teal-500 focus:ring-teal-500 sm:text-sm">
                @error('event_starts_at')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
            </div>
            <div>
                <label for="event_ends_at" class="block text-sm font-medium text-stone-700">Ends at (optional)</label>
                <input id="event_ends_at" type="datetime-local" name="event_ends_at" value="{{ old('event_ends_at', $event->event_ends_at ? $event->event_ends_at->format('Y-m-d\TH:i') : '') }}"
                    class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-teal-500 focus:ring-teal-500 sm:text-sm">
                @error('event_ends_at')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
            </div>
        </div>

        <div>
            <label for="link_url" class="block text-sm font-medium text-stone-700">Link URL</label>
            <input id="link_url" type="url" name="link_url" value="{{ old('link_url', $event->link_url) }}" placeholder="https://…"
                class="mt-1 block w-full rounded-lg border-stone-300 shadow-sm focus:border-teal-500 focus:ring-teal-500 sm:text-sm">
        </div>

        <div>
            <label for="sort_order" class="block text-sm font-medium text-stone-700">Sort order</label>
            <input id="sort_order" type="number" name="sort_order" min="0" value="{{ old('sort_order', $event->sort_order ?? 0) }}"
                class="mt-1 block w-32 rounded-lg border-stone-300 shadow-sm focus:border-teal-500 focus:ring-teal-500 sm:text-sm">
        </div>

        <div class="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <label class="flex cursor-pointer items-center gap-3">
                <input type="hidden" name="is_active" value="0">
                <input type="checkbox" name="is_active" value="1" class="h-4 w-4 rounded border-stone-300 text-teal-600 focus:ring-teal-500" {{ old('is_active', $event->is_active ?? true) ? 'checked' : '' }}>
                <span class="text-sm font-medium text-stone-800">Active</span>
            </label>
        </div>

        <div class="flex flex-wrap gap-3 pt-2">
            <button type="submit" class="inline-flex items-center justify-center rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2">
                {{ $editing ? 'Save changes' : 'Create event' }}
            </button>
            <a href="{{ route('admin.events.index') }}" class="inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-700 shadow-sm transition hover:bg-stone-50">Cancel</a>
        </div>
    </form>
@endsection
