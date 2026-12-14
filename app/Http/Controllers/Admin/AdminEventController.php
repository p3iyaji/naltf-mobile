<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\UpcomingEvent;
use App\Support\PublicImageStorage;
use Illuminate\Http\Request;

class AdminEventController extends Controller
{
    public function index()
    {
        $events = UpcomingEvent::query()
            ->withCount('registrations')
            ->orderBy('event_starts_at')
            ->orderByDesc('id')
            ->get();

        return view('admin.events.index', compact('events'));
    }

    public function registrations(UpcomingEvent $event)
    {
        $registrations = $event->registrations()
            ->orderByDesc('created_at')
            ->paginate(40)
            ->withQueryString();

        return view('admin.events.registrations', compact('event', 'registrations'));
    }

    public function create()
    {
        return view('admin.events.form', ['event' => new UpcomingEvent]);
    }

    public function store(Request $request)
    {
        $v = $this->validated($request);
        unset($v['image'], $v['remove_image']);
        $v['image_url'] = $this->resolveImageUrl($request, null);
        UpcomingEvent::create($v);

        return redirect()->route('admin.events.index')->with('status', 'Event created.');
    }

    public function edit(UpcomingEvent $event)
    {
        return view('admin.events.form', ['event' => $event]);
    }

    public function update(Request $request, UpcomingEvent $event)
    {
        $v = $this->validated($request);
        unset($v['image'], $v['remove_image']);
        $v['image_url'] = $this->resolveImageUrl($request, $event);
        $event->update($v);

        return redirect()->route('admin.events.index')->with('status', 'Event updated.');
    }

    public function destroy(UpcomingEvent $event)
    {
        PublicImageStorage::deleteIfManaged($event->image_url);
        $event->delete();

        return redirect()->route('admin.events.index')->with('status', 'Event deleted.');
    }

    private function validated(Request $request): array
    {
        $v = $request->validate([
            'image' => ['nullable', 'image', 'max:5120'],
            'remove_image' => ['sometimes', 'boolean'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'image_url' => ['nullable', 'string', 'max:2048'],
            'location' => ['nullable', 'string', 'max:255'],
            'event_starts_at' => ['required', 'date'],
            'event_ends_at' => ['nullable', 'date', 'after_or_equal:event_starts_at'],
            'link_url' => ['nullable', 'string', 'max:2048'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);
        $v['is_active'] = $request->boolean('is_active');
        $v['sort_order'] = (int) ($request->input('sort_order', 0));
        $v['event_ends_at'] = ! empty($v['event_ends_at'] ?? null) ? $v['event_ends_at'] : null;

        return $v;
    }

    private function resolveImageUrl(Request $request, ?UpcomingEvent $existing): ?string
    {
        if ($request->hasFile('image')) {
            if ($existing?->image_url) {
                PublicImageStorage::deleteIfManaged($existing->image_url);
            }

            return PublicImageStorage::store($request->file('image'), 'events');
        }

        if ($request->boolean('remove_image')) {
            if ($existing?->image_url) {
                PublicImageStorage::deleteIfManaged($existing->image_url);
            }

            return null;
        }

        $manual = $request->input('image_url');
        if ($manual === null || $manual === '') {
            return $existing?->image_url;
        }

        if ($existing?->image_url
            && str_starts_with($existing->image_url, '/storage/')
            && $manual !== $existing->image_url
            && ! str_starts_with($manual, '/storage/')) {
            PublicImageStorage::deleteIfManaged($existing->image_url);
        }

        return $manual;
    }
}
