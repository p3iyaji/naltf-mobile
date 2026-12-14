<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\EventRegistration;
use App\Models\UpcomingEvent;
use App\Services\NassLibraryService;
use App\Support\ApiUserFromToken;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EventRegistrationController extends Controller
{
    public function __construct(
        protected NassLibraryService $nassLibraryService
    ) {}

    /**
     * List event IDs the current user (by email) has already registered for.
     */
    public function myRegistrations(Request $request): JsonResponse
    {
        $token = $request->bearerToken();
        if ($token) {
            $user = ApiUserFromToken::resolve($request, $this->nassLibraryService);
            if (! $user) {
                return response()->json([
                    'status' => false,
                    'message' => 'Unauthorized',
                ], 401);
            }

            $email = ApiUserFromToken::normalizeEmail($user['email'] ?? null);
            if (! $email) {
                return response()->json([
                    'status' => true,
                    'data' => ['event_ids' => []],
                ]);
            }

            $ids = EventRegistration::query()
                ->where('email', $email)
                ->pluck('upcoming_event_id')
                ->unique()
                ->values()
                ->all();

            return response()->json([
                'status' => true,
                'data' => ['event_ids' => $ids],
            ]);
        }

        return response()->json([
            'status' => true,
            'data' => ['event_ids' => []],
        ]);
    }

    public function store(Request $request, UpcomingEvent $event): JsonResponse
    {
        if (! $event->isRegisterable()) {
            return response()->json([
                'status' => false,
                'message' => 'This event is not open for registration.',
            ], 422);
        }

        $user = ApiUserFromToken::resolve($request, $this->nassLibraryService);

        if ($user) {
            $email = ApiUserFromToken::normalizeEmail($user['email'] ?? null);
            if (! $email) {
                return response()->json([
                    'status' => false,
                    'message' => 'Your account does not have an email on file; cannot register.',
                ], 422);
            }
            $name = is_string($user['name'] ?? null) ? $user['name'] : null;
            $phone = is_string($user['phone'] ?? null) ? $user['phone'] : null;
            $nassUserId = isset($user['id']) ? (string) $user['id'] : null;
        } else {
            $validator = Validator::make($request->all(), [
                'name' => ['required', 'string', 'max:255'],
                'email' => ['required', 'string', 'email', 'max:255'],
                'phone' => ['nullable', 'string', 'max:40'],
            ]);
            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation Error',
                    'errors' => $validator->errors(),
                ], 422);
            }
            $email = ApiUserFromToken::normalizeEmail($validator->validated()['email']);
            $name = $validator->validated()['name'];
            $phone = $validator->validated()['phone'] ?? null;
            $nassUserId = null;
        }

        if (EventRegistration::query()->where('upcoming_event_id', $event->id)->where('email', $email)->exists()) {
            return response()->json([
                'status' => false,
                'message' => 'You are already registered for this event.',
            ], 422);
        }

        $registration = EventRegistration::create([
            'upcoming_event_id' => $event->id,
            'email' => $email,
            'name' => $name,
            'phone' => $phone,
            'nass_user_id' => $nassUserId,
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Registration successful.',
            'data' => [
                'registration' => [
                    'id' => $registration->id,
                    'upcoming_event_id' => $registration->upcoming_event_id,
                ],
            ],
        ], 201);
    }
}
