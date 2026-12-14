<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Ad;
use App\Support\PublicImageStorage;
use Illuminate\Http\Request;

class AdminAdController extends Controller
{
    public function index()
    {
        $ads = Ad::query()->orderBy('sort_order')->orderByDesc('id')->get();

        return view('admin.ads.index', compact('ads'));
    }

    public function create()
    {
        return view('admin.ads.form', ['ad' => new Ad]);
    }

    public function store(Request $request)
    {
        $v = $this->validated($request);
        unset($v['image'], $v['remove_image']);
        $v['image_url'] = $this->resolveImageUrl($request, null);
        Ad::create($v);

        return redirect()->route('admin.ads.index')->with('status', 'Ad created.');
    }

    public function edit(Ad $ad)
    {
        return view('admin.ads.form', compact('ad'));
    }

    public function update(Request $request, Ad $ad)
    {
        $v = $this->validated($request);
        unset($v['image'], $v['remove_image']);
        $v['image_url'] = $this->resolveImageUrl($request, $ad);
        $ad->update($v);

        return redirect()->route('admin.ads.index')->with('status', 'Ad updated.');
    }

    public function destroy(Ad $ad)
    {
        PublicImageStorage::deleteIfManaged($ad->image_url);
        $ad->delete();

        return redirect()->route('admin.ads.index')->with('status', 'Ad deleted.');
    }

    private function validated(Request $request): array
    {
        $v = $request->validate([
            'image' => ['nullable', 'image', 'max:5120'],
            'remove_image' => ['sometimes', 'boolean'],
            'title' => ['required', 'string', 'max:255'],
            'body' => ['nullable', 'string'],
            'image_url' => ['nullable', 'string', 'max:2048'],
            'link_url' => ['nullable', 'string', 'max:2048'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
        ]);
        $v['is_active'] = $request->boolean('is_active');
        $v['sort_order'] = (int) ($request->input('sort_order', 0));
        $v['starts_at'] = ! empty($v['starts_at'] ?? null) ? $v['starts_at'] : null;
        $v['ends_at'] = ! empty($v['ends_at'] ?? null) ? $v['ends_at'] : null;

        return $v;
    }

    private function resolveImageUrl(Request $request, ?Ad $existing): ?string
    {
        if ($request->hasFile('image')) {
            if ($existing?->image_url) {
                PublicImageStorage::deleteIfManaged($existing->image_url);
            }

            return PublicImageStorage::store($request->file('image'), 'ads');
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
