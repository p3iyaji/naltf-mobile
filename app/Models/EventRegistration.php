<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EventRegistration extends Model
{
    protected $fillable = [
        'upcoming_event_id',
        'email',
        'name',
        'phone',
        'nass_user_id',
    ];

    public function event(): BelongsTo
    {
        return $this->belongsTo(UpcomingEvent::class, 'upcoming_event_id');
    }
}
