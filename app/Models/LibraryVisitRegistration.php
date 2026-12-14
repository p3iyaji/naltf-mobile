<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LibraryVisitRegistration extends Model
{
    /** User-facing reference (e.g. for confirmations and desk lookup). */
    public function formattedRegistrationNumber(): string
    {
        return 'LVR-'.str_pad((string) $this->id, 6, '0', STR_PAD_LEFT);
    }

    protected $fillable = [
        'first_name',
        'middle_name',
        'last_name',
        'email',
        'phone',
        'date_of_birth',
        'address',
        'nationality',
        'state_of_origin',
        'id_document_path',
    ];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
        ];
    }
}
