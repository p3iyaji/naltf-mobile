<?php

use App\Models\EventRegistration;
use App\Models\LibraryVisitRegistration;
use App\Services\NassLibraryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

it('permanently deletes the authenticated account and associated local data', function () {
    Storage::fake('public');
    Storage::fake('local');
    Storage::disk('public')->put('library-visit-ids/government-id.pdf', 'personal data');

    DB::table('upcoming_events')->insert([
        'id' => 10,
        'title' => 'Public event',
        'description' => 'Description',
        'event_starts_at' => now()->addDay(),
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    EventRegistration::create([
        'upcoming_event_id' => 10,
        'email' => 'person@example.com',
        'name' => 'Person',
        'nass_user_id' => '42',
    ]);

    LibraryVisitRegistration::create([
        'first_name' => 'Test',
        'last_name' => 'Person',
        'email' => 'PERSON@example.com',
        'phone' => '08000000000',
        'date_of_birth' => '1990-01-01',
        'address' => 'Address',
        'nationality' => 'Nigerian',
        'state_of_origin' => 'FCT',
        'id_document_path' => 'library-visit-ids/government-id.pdf',
    ]);

    $nass = Mockery::mock(NassLibraryService::class);
    $nass->shouldReceive('getProfile')
        ->once()
        ->with('active-token')
        ->andReturn([
            'success' => true,
            'data' => ['id' => 42, 'email' => 'Person@example.com', 'name' => 'Person'],
        ]);
    $nass->shouldReceive('login')
        ->once()
        ->with('person@example.com', 'correct-password')
        ->andReturn([
            'success' => true,
            'data' => [
                'token' => 'recent-token',
                'user' => ['id' => 42, 'email' => 'person@example.com'],
            ],
        ]);
    $nass->shouldReceive('deleteAccount')
        ->once()
        ->with('recent-token', [
            'password' => 'correct-password',
            'password_confirmation' => 'correct-password',
        ])
        ->andReturn([
            'success' => true,
            'status' => 200,
            'message' => 'Deleted',
        ]);
    app()->instance(NassLibraryService::class, $nass);

    $response = $this->withToken('active-token')->deleteJson('http://localhost/api/v1/account', [
        'password' => 'correct-password',
        'password_confirmation' => 'correct-password',
    ]);

    $response
        ->assertOk()
        ->assertJsonPath('status', true);
    expect(EventRegistration::query()->count('*'))->toBe(0)
        ->and(LibraryVisitRegistration::query()->count('*'))->toBe(0);
    Storage::disk('public')->assertMissing('library-visit-ids/government-id.pdf');
});

it('does not delete data when recent password authentication fails', function () {
    DB::table('upcoming_events')->insert([
        'id' => 11,
        'title' => 'Public event',
        'description' => 'Description',
        'event_starts_at' => now()->addDay(),
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    EventRegistration::create([
        'upcoming_event_id' => 11,
        'email' => 'person@example.com',
        'nass_user_id' => '42',
    ]);

    $nass = Mockery::mock(NassLibraryService::class);
    $nass->shouldReceive('getProfile')
        ->once()
        ->andReturn([
            'success' => true,
            'data' => ['id' => 42, 'email' => 'person@example.com'],
        ]);
    $nass->shouldReceive('login')
        ->once()
        ->with('person@example.com', 'wrong-password')
        ->andReturn([
            'success' => false,
            'message' => 'Invalid credentials',
        ]);
    $nass->shouldNotReceive('deleteAccount');
    app()->instance(NassLibraryService::class, $nass);

    $response = $this->withToken('active-token')->deleteJson('http://localhost/api/v1/account', [
        'password' => 'wrong-password',
        'password_confirmation' => 'wrong-password',
    ]);

    $response
        ->assertUnprocessable()
        ->assertJsonPath('code', 'REAUTHENTICATION_FAILED');
    expect(EventRegistration::query()->count('*'))->toBe(1);
});

it('restores local personal data when upstream account deletion fails', function () {
    Storage::fake('public');
    Storage::fake('local');
    Storage::disk('public')->put('library-visit-ids/government-id.pdf', 'personal data');

    LibraryVisitRegistration::create([
        'first_name' => 'Test',
        'last_name' => 'Person',
        'email' => 'person@example.com',
        'phone' => '08000000000',
        'date_of_birth' => '1990-01-01',
        'address' => 'Address',
        'nationality' => 'Nigerian',
        'state_of_origin' => 'FCT',
        'id_document_path' => 'library-visit-ids/government-id.pdf',
    ]);

    $nass = Mockery::mock(NassLibraryService::class);
    $nass->shouldReceive('getProfile')->once()->andReturn([
        'success' => true,
        'data' => ['id' => 42, 'email' => 'person@example.com'],
    ]);
    $nass->shouldReceive('login')->once()->andReturn([
        'success' => true,
        'data' => [
            'token' => 'recent-token',
            'user' => ['id' => 42, 'email' => 'person@example.com'],
        ],
    ]);
    $nass->shouldReceive('deleteAccount')->once()->andReturn([
        'success' => false,
        'status' => 503,
        'message' => 'Deletion service unavailable',
    ]);
    $nass->shouldReceive('logout')->once()->with('recent-token');
    app()->instance(NassLibraryService::class, $nass);

    $response = $this->withToken('active-token')->deleteJson('http://localhost/api/v1/account', [
        'password' => 'correct-password',
        'password_confirmation' => 'correct-password',
    ]);

    $response->assertServiceUnavailable();
    expect(LibraryVisitRegistration::query()->count('*'))->toBe(1);
    Storage::disk('public')->assertExists('library-visit-ids/government-id.pdf');
});
