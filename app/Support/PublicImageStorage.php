<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class PublicImageStorage
{
    /** Store uploaded image on the public disk; returns URL path for API/mobile (e.g. /storage/ads/…). */
    public static function store(UploadedFile $file, string $directory): string
    {
        $path = $file->store($directory, 'public');

        return '/storage/'.$path;
    }

    /** Delete a file previously stored under public disk when URL is /storage/…. */
    public static function deleteIfManaged(?string $storedUrl): void
    {
        if ($storedUrl === null || $storedUrl === '') {
            return;
        }
        if (! str_starts_with($storedUrl, '/storage/')) {
            return;
        }
        $relative = substr($storedUrl, strlen('/storage/'));
        if ($relative !== '' && Storage::disk('public')->exists($relative)) {
            Storage::disk('public')->delete($relative);
        }
    }
}
