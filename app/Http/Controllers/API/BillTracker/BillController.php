<?php

namespace App\Http\Controllers\API\BillTracker;

use App\Http\Controllers\Controller;
use App\Services\BillTrackerService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class BillController extends Controller
{
    protected $billTracker;

    public function __construct(BillTrackerService $billTracker)
    {
        $this->billTracker = $billTracker;
    }

    /**
     * Get all bills with optional filters
     */
    public function index(Request $request): JsonResponse
    {
        $filters = array_filter(
            $request->only(['status', 'source', 'number', 'sponsorName']),
            static fn ($v) => $v !== null && $v !== ''
        );
        foreach (['status', 'source'] as $key) {
            if (isset($filters[$key]) && is_string($filters[$key]) && strcasecmp(trim($filters[$key]), 'all') === 0) {
                unset($filters[$key]);
            }
        }
        $pagination = $request->only(['limit', 'page']);
        // Upstream BillTracker often returns an empty list when pagination is omitted entirely.
        if ($pagination === [] || (! isset($pagination['limit']) && ! isset($pagination['page']))) {
            $pagination['limit'] = 500;
            $pagination['page'] = 1;
        }

        $bills = $this->billTracker->getBills($filters, $pagination);

        // Large HTML summaries from upstream can blow PHP memory when logging + JSON encoding.
        foreach ($bills as $i => $bill) {
            if (! is_array($bill)) {
                continue;
            }
            foreach (['summary', 'description', 'content', 'body'] as $k) {
                if (isset($bill[$k]) && is_string($bill[$k]) && strlen($bill[$k]) > 6000) {
                    $bill[$k] = substr($bill[$k], 0, 6000).'…';
                }
            }
            $bills[$i] = $bill;
        }

        return response()->json([
            'success' => true,
            'data' => $bills,
            'count' => count($bills),
            'filters_applied' => $filters
        ]);
    }

    /**
     * Get a specific bill by ID
     */
    public function show($id): JsonResponse
    {
        $bill = $this->billTracker->getBillById($id);

        if (!$bill) {
            return response()->json([
                'success' => false,
                'message' => 'Bill not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $bill
        ]);
    }

    /**
     * Get bills by status
     */
    public function byStatus($status): JsonResponse
    {
        $bills = $this->billTracker->getBills(['status' => $status]);

        return response()->json([
            'success' => true,
            'status' => $status,
            'data' => $bills,
            'count' => count($bills)
        ]);
    }

    /**
     * Get bills by sponsor
     */
    public function bySponsor(Request $request): JsonResponse
    {
        $sponsorName = $request->input('name');

        if (!$sponsorName) {
            return response()->json([
                'success' => false,
                'message' => 'Sponsor name is required'
            ], 400);
        }

        $bills = $this->billTracker->getBills(['sponsorName' => $sponsorName]);

        return response()->json([
            'success' => true,
            'sponsor' => $sponsorName,
            'data' => $bills,
            'count' => count($bills)
        ]);
    }
}
