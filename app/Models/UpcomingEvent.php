<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UpcomingEvent extends Model
{
    protected $table = 'upcoming_events';

    protected $fillable = [
        'title',
        'description',
        'image_url',
        'location',
        'event_starts_at',
        'event_ends_at',
        'link_url',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'event_starts_at' => 'datetime',
            'event_ends_at' => 'datetime',
        ];
    }

    /**
     * Events to show in the app: active and not fully over.
     *
     * - If `event_ends_at` is set: visible until that time passes (multi-day / ongoing).
     * - If it is null: visible while start is in the future, or for the whole calendar day of
     *   `event_starts_at` (common “today’s event” with no end time — avoids disappearing after start).
     */
    public function scopeUpcoming($query)
    {
        return $query
            ->where('is_active', true)
            ->where(function ($q) {
                $q->where(function ($w) {
                    $w->whereNotNull('event_ends_at')
                        ->where('event_ends_at', '>=', now());
                })->orWhere(function ($w) {
                    $w->whereNull('event_ends_at')
                        ->where(function ($inner) {
                            $inner->where('event_starts_at', '>=', now())
                                ->orWhereDate('event_starts_at', today());
                        });
                });
            });
    }

    public function registrations(): HasMany
    {
        return $this->hasMany(EventRegistration::class, 'upcoming_event_id');
    }

    /**
     * Whether new registrations are accepted (active and not past the end of the event window).
     */
    public function isRegisterable(): bool
    {
        if (! $this->is_active) {
            return false;
        }

        $deadline = $this->event_ends_at ?? $this->event_starts_at;

        return $deadline >= now();
    }
}
