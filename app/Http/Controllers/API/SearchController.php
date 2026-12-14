<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Services\BillTrackerService;
use App\Services\NassLibraryService;
use App\Services\WordPressService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class SearchController extends Controller
{
    protected $nassService;

    protected $billTracker;

    protected $wordPress;

    public function __construct(
        NassLibraryService $nassService,
        BillTrackerService $billTracker,
        WordPressService $wordPress
    ) {
        $this->nassService = $nassService;
        $this->billTracker = $billTracker;
        $this->wordPress = $wordPress;
    }

    /**
     * Advanced search across categories, resources, and FAQs
     * With authentication-aware file display for resources
     */
    public function advancedSearch(Request $request): JsonResponse
    {
        $rawQuery = trim((string) $request->input('q', ''));
        $query = strtolower($rawQuery);
        $type = strtolower(trim((string) $request->input('type', 'all')));
        $token = $request->bearerToken();
        $isAuthenticated = ! is_null($token);

        $filterYear = $this->parseOptionalInt($request->input('year'));
        $filterMonth = $this->parseOptionalInt($request->input('month'));
        $filterCategoryId = $this->parseOptionalInt($request->input('category_id'));
        if ($filterYear !== null && ($filterYear < 1900 || $filterYear > 2100)) {
            $filterYear = null;
        }
        if ($filterMonth !== null && ($filterMonth < 1 || $filterMonth > 12)) {
            $filterMonth = null;
        }

        Log::info('=== SEARCH DEBUG ===', [
            'query' => $query,
            'type' => $type,
            'authenticated' => $isAuthenticated,
            'token_exists' => ! is_null($token),
            'filters' => ['year' => $filterYear, 'month' => $filterMonth, 'category_id' => $filterCategoryId],
        ]);

        $results = [
            'nass_library' => [
                'categories' => [],
                'resources' => [],
                'faqs' => [],
            ],
            'bill_tracker' => [
                'bills' => [],
                'members' => [],
                'assemblies' => [],
            ],
            'wordpress' => [
                'news' => [],
                'pages' => [],
            ],
        ];

        // Search in Nass Library
        // `library` = all E-Library content only (no Bill Tracker / WordPress).
        // Search in categories (always public)
        if ($type === 'all' || $type === 'library' || $type === 'categories') {
            try {
                $categories = $this->nassService->getCategories();
                $results['categories'] = array_values(array_filter($categories, function ($category) use ($query) {
                    return empty($query) ||
                        str_contains(strtolower($category['name'] ?? ''), $query) ||
                        str_contains(strtolower($category['description'] ?? ''), $query);
                }));
            } catch (\Throwable $e) {
                Log::warning('Search categories failed', ['error' => $e->getMessage()]);
                $results['categories'] = [];
            }
        }

        // Search in resources (with authentication awareness)
        if ($type === 'all' || $type === 'library' || $type === 'resources') {
            try {
                // Use authenticated method if token exists
                if ($token) {
                    Log::info('Fetching resources with auth token');
                    $resources = $this->nassService->getResourcesWithAuth(null, $token);
                } else {
                    Log::info('Fetching public resources (no token)');
                    $resources = $this->nassService->getResources();
                }

                // Filter resources by query - PRESERVE ALL DATA during filtering
                $filteredResources = [];
                foreach ($resources as $resource) {
                    if (empty($query)) {
                        $filteredResources[] = $resource;

                        continue;
                    }

                    $matches = str_contains(strtolower($resource['title'] ?? ''), $query)
                        || str_contains(strtolower($resource['abstract'] ?? ''), $query)
                        || str_contains(strtolower($resource['description'] ?? ''), $query)
                        || str_contains(strtolower($resource['authors'] ?? ''), $query)
                        || str_contains(strtolower($resource['tags'] ?? ''), $query);

                    if ($matches) {
                        $filteredResources[] = $resource;
                    }
                }

                // Transform each resource
                $results['resources'] = array_values(array_map(function ($resource) use ($isAuthenticated, $token) {
                    return $this->transformResource($resource, $isAuthenticated, $token);
                }, $filteredResources));
            } catch (\Throwable $e) {
                Log::warning('Search resources failed', ['error' => $e->getMessage()]);
                $results['resources'] = [];
            }
        }

        // Search in FAQs (always public)
        if ($type === 'all' || $type === 'library' || $type === 'faqs') {
            try {
                $faqs = $this->nassService->getFaqs();
                $results['faqs'] = array_values(array_filter($faqs, function ($faq) use ($query) {
                    return empty($query) ||
                        str_contains(strtolower($faq['question'] ?? ''), $query) ||
                        str_contains(strtolower($faq['answer'] ?? ''), $query);
                }));
            } catch (\Throwable $e) {
                Log::warning('Search faqs failed', ['error' => $e->getMessage()]);
                $results['faqs'] = [];
            }
        }

        // Search BillTracker (`billtracker` = bills + members + assemblies only)
        // BillTracker pagination can be expensive, so keep it narrower when `type=all`
        // (used by Latest News) but expand it for bill-scoped searches.
        // When searching from the Latest News screen we want matches from *all* sections,
        // but BillTracker pagination is expensive—so we limit max matches and stop early.
        // `type=all` is triggered from the Latest News tab.
        // We still cap for performance, but not so tightly that late-page member names are missed.
        // Scan deeper for Latest News global searches so BillTracker
        // bills/members/assemblies matches are not missed.
        // (This also reduces the need for expensive fallbacks.)
        $btPageSize = $type === 'all' ? 200 : 400;
        $btMaxPages = $type === 'all' ? 35 : 50;
        $btMaxMatches = $type === 'all' ? 250 : null;

        if ($type === 'all' || $type === 'billtracker' || $type === 'bills') {
            try {
                $results['bill_tracker']['bills'] = $this->searchBills($query, $btPageSize, $btMaxPages, $btMaxMatches);
            } catch (\Throwable $e) {
                Log::warning('Search bill bills failed', ['error' => $e->getMessage()]);
                $results['bill_tracker']['bills'] = [];
            }
        }

        if ($type === 'all' || $type === 'billtracker' || $type === 'members') {
            try {
                $results['bill_tracker']['members'] = $this->searchMembers($query, $btPageSize, $btMaxPages, $btMaxMatches);
            } catch (\Throwable $e) {
                Log::warning('Search bill members failed', ['error' => $e->getMessage()]);
                $results['bill_tracker']['members'] = [];
            }
        }

        if ($type === 'all' || $type === 'billtracker' || $type === 'assemblies') {
            try {
                $results['bill_tracker']['assemblies'] = $this->searchAssemblies($query, $btPageSize, $btMaxPages, $btMaxMatches);
            } catch (\Throwable $e) {
                Log::warning('Search bill assemblies failed', ['error' => $e->getMessage()]);
                $results['bill_tracker']['assemblies'] = [];
            }
        }

        // Search WordPress (before building flat so counts are correct)
        // Use original casing for WP REST `search` — some installs are sensitive; strtolower is kept for local filters above.
        if ($type === 'all' || $type === 'wordpress' || $type === 'news') {
            try {
                $results['wordpress']['news'] = $this->searchWordPressNews($rawQuery);
            } catch (\Throwable $e) {
                Log::warning('Search WP news failed', ['error' => $e->getMessage()]);
                $results['wordpress']['news'] = [];
            }
        }

        if ($type === 'all' || $type === 'wordpress' || $type === 'pages') {
            try {
                $results['wordpress']['pages'] = $this->searchWordPressPages($rawQuery);
            } catch (\Throwable $e) {
                Log::warning('Search WP pages failed', ['error' => $e->getMessage()]);
                $results['wordpress']['pages'] = [];
            }
        }

        // Flatten results for mobile: categories, resources, faqs, bill_tracker, wordpress at top level
        $flat = [
            'categories' => $results['categories'] ?? [],
            'resources' => $results['resources'] ?? [],
            'faqs' => $results['faqs'] ?? [],
            'bill_tracker' => $results['bill_tracker'],
            'wordpress' => [
                'news' => $results['wordpress']['news'] ?? [],
                'pages' => $results['wordpress']['pages'] ?? [],
            ],
        ];

        $flat = $this->applyAdvancedSearchFilters($flat, $filterYear, $filterMonth, $filterCategoryId);

        $totalCount =
            count($flat['categories']) +
            count($flat['resources']) +
            count($flat['faqs']) +
            count($flat['bill_tracker']['bills']) +
            count($flat['bill_tracker']['members']) +
            count($flat['bill_tracker']['assemblies']) +
            count($flat['wordpress']['news']) +
            count($flat['wordpress']['pages']);

        return response()->json([
            'success' => true,
            'query' => $rawQuery !== '' ? $rawQuery : $query,
            'type' => $type,
            'results' => $flat,
            'total_count' => $totalCount,
            'filters' => [
                'year' => $filterYear,
                'month' => $filterMonth,
                'category_id' => $filterCategoryId,
            ],
            'counts' => [
                'categories' => count($flat['categories']),
                'resources' => count($flat['resources']),
                'faqs' => count($flat['faqs']),
                'bills' => count($flat['bill_tracker']['bills']),
                'members' => count($flat['bill_tracker']['members']),
                'assemblies' => count($flat['bill_tracker']['assemblies']),
                'news' => count($flat['wordpress']['news']),
                'pages' => count($flat['wordpress']['pages']),
            ],
        ]);
    }

    /**
     * Optional int from request (query / form). Empty string → null.
     */
    private function parseOptionalInt(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (is_int($value)) {
            return $value;
        }
        if (is_numeric($value)) {
            return (int) $value;
        }

        return null;
    }

    /**
     * Apply year/month (publication or event dates) and resource category filters after text search.
     *
     * @param  array<string, mixed>  $flat
     * @return array<string, mixed>
     */
    private function applyAdvancedSearchFilters(array $flat, ?int $year, ?int $month, ?int $categoryId): array
    {
        $dateActive = $year !== null || $month !== null;

        if ($categoryId !== null) {
            $flat['resources'] = array_values(array_filter(
                $flat['resources'] ?? [],
                fn ($r) => (int) ($r['category_id'] ?? 0) === $categoryId
            ));
        }

        if (! $dateActive) {
            return $flat;
        }

        $flat['resources'] = array_values(array_filter(
            $flat['resources'] ?? [],
            fn ($r) => $this->resourceMatchesYearMonth(is_array($r) ? $r : [], $year, $month)
        ));

        $flat['wordpress']['news'] = array_values(array_filter(
            $flat['wordpress']['news'] ?? [],
            fn ($n) => $this->wordPressItemMatchesYearMonth(is_array($n) ? $n : [], $year, $month)
        ));

        $flat['wordpress']['pages'] = array_values(array_filter(
            $flat['wordpress']['pages'] ?? [],
            fn ($p) => $this->wordPressItemMatchesYearMonth(is_array($p) ? $p : [], $year, $month)
        ));

        // Bills/assemblies often omit or use non-parseable date fields. Month-without-year was wiping
        // the entire list. Require an explicit year before applying date rules to Bill Tracker rows.
        if ($year !== null) {
            $flat['bill_tracker']['bills'] = array_values(array_filter(
                $flat['bill_tracker']['bills'] ?? [],
                fn ($b) => $this->billMatchesYearMonth(is_array($b) ? $b : [], $year, $month)
            ));

            $flat['bill_tracker']['assemblies'] = array_values(array_filter(
                $flat['bill_tracker']['assemblies'] ?? [],
                fn ($a) => $this->assemblyMatchesYearMonth(is_array($a) ? $a : [], $year, $month)
            ));
        }

        // Members rarely ship structured dates; leave unfiltered by date so name/party search still works.

        return $flat;
    }

    /**
     * @param  array<string, mixed>  $resource
     */
    private function resourceMatchesYearMonth(array $resource, ?int $year, ?int $month): bool
    {
        $parts = $this->resourcePublicationYearMonth($resource);
        if ($parts === null) {
            return false;
        }

        return $this->yearMonthPartsMatch($parts, $year, $month);
    }

    /**
     * @param  array<string, mixed>  $resource
     * @return array{y: int, m: int}|null
     */
    private function resourcePublicationYearMonth(array $resource): ?array
    {
        $yop = $resource['year_of_publication'] ?? null;
        if ($yop !== null && $yop !== '') {
            $y = (int) $yop;
            $m = null;
            $dop = $resource['date_of_publication'] ?? null;
            if (is_string($dop) && $dop !== '') {
                $ts = strtotime($dop);
                if ($ts) {
                    $m = (int) date('n', $ts);
                }
            }

            return ['y' => $y, 'm' => $m];
        }

        $dop = $resource['date_of_publication'] ?? null;
        if (is_string($dop) && $dop !== '') {
            $ts = strtotime($dop);
            if ($ts) {
                return ['y' => (int) date('Y', $ts), 'm' => (int) date('n', $ts)];
            }
        }

        return null;
    }

    /**
     * @param  array{y: int, m: int|null}  $parts
     */
    private function yearMonthPartsMatch(array $parts, ?int $year, ?int $month): bool
    {
        if ($year !== null && (int) $parts['y'] !== $year) {
            return false;
        }
        if ($month !== null) {
            if (! array_key_exists('m', $parts) || $parts['m'] === null) {
                return false;
            }
            if ((int) $parts['m'] !== $month) {
                return false;
            }
        }

        return true;
    }

    /**
     * @param  array<string, mixed>  $item
     */
    private function wordPressItemMatchesYearMonth(array $item, ?int $year, ?int $month): bool
    {
        $dateStr = $item['date'] ?? $item['modified'] ?? null;
        if (! is_string($dateStr) || $dateStr === '') {
            return false;
        }
        $ts = strtotime($dateStr);
        if (! $ts) {
            return false;
        }
        $parts = ['y' => (int) date('Y', $ts), 'm' => (int) date('n', $ts)];

        return $this->yearMonthPartsMatch($parts, $year, $month);
    }

    /**
     * @param  array<string, mixed>  $bill
     */
    private function billMatchesYearMonth(array $bill, ?int $year, ?int $month): bool
    {
        $hadSuccessfulParse = false;
        foreach ([
            'introduced', 'firstReading', 'secondReading', 'thirdReading', 'dateReportLaid', 'lastUpdated',
            'first_reading', 'second_reading', 'third_reading', 'date_report_laid', 'last_updated',
        ] as $key) {
            $raw = $bill[$key] ?? null;
            $ts = $this->billTrackerDateToTimestamp($raw);
            if ($ts === null) {
                continue;
            }
            $hadSuccessfulParse = true;
            $parts = ['y' => (int) date('Y', $ts), 'm' => (int) date('n', $ts)];
            if ($this->yearMonthPartsMatch($parts, $year, $month)) {
                return true;
            }
        }

        // No usable dates on this bill — do not hide it from year/month refinement.
        if (! $hadSuccessfulParse) {
            return true;
        }

        return false;
    }

    /**
     * @param  array<string, mixed>  $assembly
     */
    private function assemblyMatchesYearMonth(array $assembly, ?int $year, ?int $month): bool
    {
        $hadSuccessfulParse = false;
        foreach (['startDate', 'start_date', 'endDate', 'end_date'] as $key) {
            $raw = $assembly[$key] ?? null;
            $ts = $this->billTrackerDateToTimestamp($raw);
            if ($ts === null) {
                continue;
            }
            $hadSuccessfulParse = true;
            $parts = ['y' => (int) date('Y', $ts), 'm' => (int) date('n', $ts)];
            if ($this->yearMonthPartsMatch($parts, $year, $month)) {
                return true;
            }
        }

        if (! $hadSuccessfulParse) {
            return true;
        }

        return false;
    }

    /**
     * BillTracker rows may use ISO strings or Unix epoch (seconds/ms) from upstream.
     *
     * @return int|null Unix timestamp or null if unusable
     */
    private function billTrackerDateToTimestamp(mixed $raw): ?int
    {
        if (is_int($raw) || is_float($raw)) {
            $n = (int) $raw;
            if ($n > 1_000_000_000_000) {
                $n = (int) ($n / 1000);
            }
            if ($n > 1_000_000_000) {
                return $n;
            }

            return null;
        }
        if (! is_string($raw) || $raw === '') {
            return null;
        }
        $ts = strtotime($raw);

        return $ts ? (int) $ts : null;
    }

    /**
     * Stable id for deduping BillTracker pages (upstream often ignores `page` and repeats page 1).
     *
     * @param  array<string, mixed>  $row
     */
    private function billTrackerRowStableKey(array $row): ?string
    {
        foreach (['id', 'externalId', 'external_id', '_id', 'memberId', 'member_id', 'uuid', 'UUID'] as $k) {
            if (isset($row[$k]) && $row[$k] !== null && $row[$k] !== '') {
                return 'id:'.strtolower(trim((string) $row[$k]));
            }
        }
        foreach (['member', 'Member'] as $nk) {
            if (isset($row[$nk]) && is_array($row[$nk])) {
                $inner = $this->billTrackerRowStableKey($row[$nk]);
                if ($inner !== null) {
                    return $inner;
                }
            }
        }
        if (isset($row['number']) && $row['number'] !== null && $row['number'] !== '') {
            return 'num:'.strtolower(trim((string) $row['number']));
        }

        $name = trim((string) ($row['name'] ?? $row['fullName'] ?? $row['full_name'] ?? $row['Name'] ?? ''));
        if ($name !== '') {
            $party = trim((string) ($row['party'] ?? $row['Party'] ?? ''));
            $state = trim((string) ($row['state'] ?? $row['State'] ?? ''));

            return 'nm:'.strtolower($name).'|'.strtolower($party).'|'.strtolower($state);
        }

        return null;
    }

    /**
     * @param  array<int, array<string, mixed>>  $rows
     * @return array<int, array<string, mixed>>
     */
    private function dedupeBillTrackerRows(array $rows): array
    {
        $seen = [];
        $out = [];
        foreach ($rows as $row) {
            if (! is_array($row)) {
                continue;
            }
            $key = $this->billTrackerRowStableKey($row);
            if ($key !== null) {
                if (isset($seen[$key])) {
                    continue;
                }
                $seen[$key] = true;
            }
            $out[] = $row;
        }

        return $out;
    }

    /**
     * Unified search across both platforms
     */
    public function unifiedSearch(Request $request): JsonResponse
    {
        $query = strtolower(trim((string) $request->input('q', '')));
        $limit = $request->input('limit', 20);

        $allResults = [];

        // Search Nass Library
        $categories = $this->searchNassCategories($query);
        foreach ($categories as $item) {
            $allResults[] = [
                'type' => 'nass_category',
                'source' => 'Nass Library',
                'id' => $item['id'],
                'title' => $item['name'],
                'description' => $item['description'] ?? '',
                'image' => $item['cover_image'] ?? null,
                'url' => "/categories/{$item['slug']}",
                'relevance_score' => $this->calculateRelevance($query, $item['name'], $item['description'] ?? ''),
            ];
        }

        // Search Nass Resources
        $resources = $this->searchNassResources($query);
        foreach ($resources as $item) {
            $allResults[] = [
                'type' => 'nass_resource',
                'source' => 'Nass Library',
                'id' => $item['id'],
                'title' => $item['title'] ?? $item['name'] ?? 'Resource',
                'description' => $item['description'] ?? '',
                'url' => "/resources/{$item['id']}",
                'relevance_score' => $this->calculateRelevance($query, $item['title'] ?? '', $item['description'] ?? ''),
            ];
        }

        // Search Bills (do not load the full catalog when `q` is empty)
        $bills = $query !== '' ? $this->searchBills($query) : [];
        foreach ($bills as $item) {
            $allResults[] = [
                'type' => 'bill',
                'source' => 'BillTracker',
                'id' => $item['id'],
                'number' => $item['number'] ?? '',
                'title' => $item['title'],
                'summary' => $item['summary'] ?? '',
                'status' => $item['status'] ?? '',
                'sponsor' => $item['sponsorName'] ?? '',
                'url' => "/bills/{$item['id']}",
                'relevance_score' => $this->calculateRelevance($query, $item['title'], $item['summary'] ?? ''),
            ];
        }

        // Search Members
        $members = $query !== '' ? $this->searchMembers($query) : [];
        foreach ($members as $item) {
            $allResults[] = [
                'type' => 'member',
                'source' => 'BillTracker',
                'id' => $item['id'],
                'name' => $item['name'],
                'party' => $item['party'] ?? '',
                'state' => $item['state'] ?? '',
                'chamber' => $item['chamber'] ?? '',
                'position' => $item['position'] ?? '',
                'image' => $item['imageUrl'] ?? null,
                'url' => "/members/{$item['id']}",
                'relevance_score' => $this->calculateRelevance($query, $item['name'], $item['biography'] ?? ''),
            ];
        }

        // Search Assemblies
        $assemblies = $query !== '' ? $this->searchAssemblies($query) : [];
        foreach ($assemblies as $item) {
            $allResults[] = [
                'type' => 'assembly',
                'source' => 'BillTracker',
                'id' => $item['id'],
                'name' => $item['name'],
                'status' => $item['status'] ?? '',
                'start_date' => $item['startDate'] ?? '',
                'end_date' => $item['endDate'] ?? null,
                'url' => "/assemblies/{$item['id']}",
                'relevance_score' => $this->calculateRelevance($query, $item['name']),
            ];
        }

        // Search WordPress News (Posts)
        $news = $this->searchWordPressNews($query);
        foreach ($news as $item) {
            $allResults[] = [
                'type' => 'news',
                'source' => 'NALTF',
                'source_type' => 'News',
                'id' => $item['id'],
                'title' => $item['title'],
                'description' => $item['excerpt'] ?? '',
                'content' => $item['content'] ?? '',
                'image' => $item['featured_image'] ?? null,
                'author' => $item['author'] ?? '',
                'url' => $item['link'] ?? "/news/{$item['id']}",
                'date' => $item['date'] ?? null,
                'relevance_score' => $this->calculateRelevance($query, $item['title'], $item['excerpt'] ?? '', $item['content'] ?? ''),
            ];
        }

        // Search WordPress Pages
        $pages = $this->searchWordPressPages($query);
        foreach ($pages as $item) {
            $allResults[] = [
                'type' => 'page',
                'source' => 'NALTF',
                'source_type' => 'Page',
                'id' => $item['id'],
                'title' => $item['title'],
                'description' => $item['excerpt'] ?? '',
                'content' => $item['content'] ?? '',
                'image' => $item['featured_image'] ?? null,
                'url' => $item['link'] ?? "/pages/{$item['id']}",
                'date' => $item['date'] ?? null,
                'relevance_score' => $this->calculateRelevance($query, $item['title'], $item['excerpt'] ?? '', $item['content'] ?? ''),
            ];
        }

        // Sort by relevance score
        usort($allResults, function ($a, $b) {
            return $b['relevance_score'] <=> $a['relevance_score'];
        });

        // Apply limit
        $allResults = array_slice($allResults, 0, $limit);

        return response()->json([
            'success' => true,
            'query' => $query,
            'results' => $allResults,
            'total_found' => count($allResults),
        ]);
    }

    /**
     * Search Nass Library categories
     */
    private function searchNassCategories($query)
    {
        $categories = $this->nassService->getCategories();

        return array_filter($categories, function ($category) use ($query) {
            return str_contains(strtolower($category['name'] ?? ''), $query)
                || str_contains(strtolower($category['description'] ?? ''), $query);
        });
    }

    /**
     * Search Nass Library resources
     */
    private function searchNassResources($query)
    {
        $resources = $this->nassService->getResources();

        return array_filter($resources, function ($resource) use ($query) {
            return str_contains(strtolower($resource['title'] ?? ''), $query)
                || str_contains(strtolower($resource['description'] ?? ''), $query)
                || str_contains(strtolower($resource['content'] ?? ''), $query);
        });
    }

    /**
     * Search Nass Library FAQs
     */
    private function searchNassFaqs($query)
    {
        $faqs = $this->nassService->getFaqs();

        return array_filter($faqs, function ($faq) use ($query) {
            return str_contains(strtolower($faq['question'] ?? ''), $query)
                || str_contains(strtolower($faq['answer'] ?? ''), $query);
        });
    }

    /**
     * Load BillTracker lists in pages — default upstream responses are capped, so search must paginate.
     *
     * @param  callable(array<string, int>): array  $fetchPage
     */
    private function fetchBillTrackerPaged(callable $fetchPage, int $pageSize = 400, int $maxPages = 40): array
    {
        $all = [];
        $seen = [];
        for ($page = 1; $page <= $maxPages; $page++) {
            $chunk = $fetchPage(['limit' => $pageSize, 'page' => $page]);
            $chunk = array_values(is_array($chunk) ? $chunk : []);
            if ($chunk === []) {
                break;
            }
            $added = 0;
            foreach ($chunk as $row) {
                if (! is_array($row)) {
                    continue;
                }
                $key = $this->billTrackerRowStableKey($row);
                if ($key !== null) {
                    if (isset($seen[$key])) {
                        continue;
                    }
                    $seen[$key] = true;
                }
                $all[] = $row;
                $added++;
            }
            // Upstream often ignores `page` and repeats the same set — avoid 50× duplicates.
            if ($added === 0) {
                break;
            }
            if (count($chunk) < $pageSize) {
                break;
            }
        }

        return $all;
    }

    /**
     * Search bills
     */
    private function searchBills($query, int $pageSize = 400, int $maxPages = 40, ?int $maxMatches = null)
    {
        if ($query === '') {
            if ($maxMatches !== null) {
                $out = [];
                $seen = [];
                for ($page = 1; $page <= $maxPages; $page++) {
                    $chunk = $this->billTracker->getBills([], ['limit' => $pageSize, 'page' => $page]);
                    $chunk = array_values(is_array($chunk) ? $chunk : []);
                    if ($chunk === []) {
                        break;
                    }
                    $added = 0;
                    foreach ($chunk as $bill) {
                        if (! is_array($bill)) {
                            continue;
                        }
                        $key = $this->billTrackerRowStableKey($bill);
                        if ($key !== null) {
                            if (isset($seen[$key])) {
                                continue;
                            }
                            $seen[$key] = true;
                        }
                        $out[] = $bill;
                        $added++;
                        if (count($out) >= $maxMatches) {
                            return array_values($out);
                        }
                    }
                    if ($added === 0) {
                        break;
                    }
                    if (count($chunk) < $pageSize) {
                        break;
                    }
                }

                return array_values($out);
            }

            return $this->fetchBillTrackerPaged(
                fn (array $pagination) => $this->billTracker->getBills([], $pagination),
                $pageSize,
                $maxPages
            );
        }

        $matchFn = function ($bill) use ($query): bool {
            if (! is_array($bill)) {
                return false;
            }

            return str_contains(strtolower($bill['title'] ?? ''), $query)
                || str_contains(strtolower($bill['summary'] ?? ''), $query)
                || str_contains(strtolower($bill['number'] ?? ''), $query)
                || str_contains(strtolower($bill['sponsorName'] ?? ''), $query)
                || str_contains(strtolower($bill['status'] ?? ''), $query)
                || str_contains(strtolower($bill['chamber'] ?? ''), $query)
                || $this->arrayContains($bill['tags'] ?? [], $query);
        };

        if ($maxMatches !== null) {
            $matches = [];
            $seen = [];
            for ($page = 1; $page <= $maxPages; $page++) {
                $chunk = $this->billTracker->getBills([], ['limit' => $pageSize, 'page' => $page]);
                $chunk = array_values(is_array($chunk) ? $chunk : []);
                if ($chunk === []) {
                    break;
                }

                $pageNew = 0;
                foreach ($chunk as $bill) {
                    if (! is_array($bill) || ! $matchFn($bill)) {
                        continue;
                    }
                    $key = $this->billTrackerRowStableKey($bill);
                    if ($key !== null) {
                        if (isset($seen[$key])) {
                            continue;
                        }
                        $seen[$key] = true;
                    }
                    $matches[] = $bill;
                    $pageNew++;
                    if (count($matches) >= $maxMatches) {
                        return array_values($matches);
                    }
                }

                if ($pageNew === 0) {
                    break;
                }
                if (count($chunk) < $pageSize) {
                    break;
                }
            }

            return array_values($matches);
        }

        $bills = $this->fetchBillTrackerPaged(
            fn (array $pagination) => $this->billTracker->getBills([], $pagination),
            $pageSize,
            $maxPages
        );

        $filtered = $this->dedupeBillTrackerRows(array_values(array_filter($bills, $matchFn)));
        if ($filtered === []) {
            // Pagination may be ignored upstream; last-resort unpaginated fallback.
            // Cap results to keep response size reasonable.
            $allBills = $this->billTracker->getBills();
            $filtered = $this->dedupeBillTrackerRows(array_values(array_filter($allBills, $matchFn)));

            return array_slice($filtered, 0, 2000);
        }

        return $filtered;
    }

    /**
     * Search members
     */
    private function searchMembers($query, int $pageSize = 400, int $maxPages = 40, ?int $maxMatches = null)
    {
        if ($query === '') {
            if ($maxMatches !== null) {
                $out = [];
                $seen = [];
                for ($page = 1; $page <= $maxPages; $page++) {
                    $chunk = $this->billTracker->getMembers([], ['limit' => $pageSize, 'page' => $page]);
                    $chunk = array_values(is_array($chunk) ? $chunk : []);
                    if ($chunk === []) {
                        break;
                    }
                    $added = 0;
                    foreach ($chunk as $member) {
                        if (! is_array($member)) {
                            continue;
                        }
                        $key = $this->billTrackerRowStableKey($member);
                        if ($key !== null) {
                            if (isset($seen[$key])) {
                                continue;
                            }
                            $seen[$key] = true;
                        }
                        $out[] = $member;
                        $added++;
                        if (count($out) >= $maxMatches) {
                            return array_values($out);
                        }
                    }
                    if ($added === 0) {
                        break;
                    }
                    if (count($chunk) < $pageSize) {
                        break;
                    }
                }

                return array_values($out);
            }

            return $this->fetchBillTrackerPaged(
                fn (array $pagination) => $this->billTracker->getMembers([], $pagination),
                $pageSize,
                $maxPages
            );
        }

        $matchFn = function ($member) use ($query): bool {
            if (! is_array($member)) {
                return false;
            }
            $haystack = $this->memberSearchHaystack($member);

            return $haystack !== '' && str_contains($haystack, $query);
        };

        if ($maxMatches !== null) {
            $matches = [];
            $seen = [];
            for ($page = 1; $page <= $maxPages; $page++) {
                $chunk = $this->billTracker->getMembers([], ['limit' => $pageSize, 'page' => $page]);
                $chunk = array_values(is_array($chunk) ? $chunk : []);
                if ($chunk === []) {
                    break;
                }

                $pageNew = 0;
                foreach ($chunk as $member) {
                    if (! is_array($member) || ! $matchFn($member)) {
                        continue;
                    }
                    $key = $this->billTrackerRowStableKey($member);
                    if ($key !== null) {
                        if (isset($seen[$key])) {
                            continue;
                        }
                        $seen[$key] = true;
                    }
                    $matches[] = $member;
                    $pageNew++;
                    if (count($matches) >= $maxMatches) {
                        return array_values($matches);
                    }
                }

                if ($pageNew === 0) {
                    break;
                }
                if (count($chunk) < $pageSize) {
                    break;
                }
            }

            return array_values($matches);
        }

        $members = $this->fetchBillTrackerPaged(
            fn (array $pagination) => $this->billTracker->getMembers([], $pagination),
            $pageSize,
            $maxPages
        );

        $filtered = $this->dedupeBillTrackerRows(array_values(array_filter($members, $matchFn)));
        if ($filtered === []) {
            $allMembers = $this->billTracker->getMembers();
            $filtered = $this->dedupeBillTrackerRows(array_values(array_filter($allMembers, $matchFn)));

            return array_slice($filtered, 0, 2000);
        }

        return $filtered;
    }

    /**
     * Flatten common member field names from upstream into one lowercase string for search.
     */
    private function memberSearchHaystack(array $member): string
    {
        $parts = [];
        foreach ([
            'name', 'fullName', 'full_name', 'Name',
            'memberName', 'member_name', 'MemberName',
            'party', 'Party', 'party_name',
            'state', 'State',
            'chamber', 'Chamber',
            'district', 'constituency', 'Constituency',
            'biography', 'bio',
        ] as $key) {
            if (! empty($member[$key]) && is_scalar($member[$key])) {
                $parts[] = (string) $member[$key];
            }
        }

        return strtolower(implode(' ', $parts));
    }

    /**
     * Search assemblies
     */
    private function searchAssemblies($query, int $pageSize = 400, int $maxPages = 40, ?int $maxMatches = null)
    {
        if ($query === '') {
            if ($maxMatches !== null) {
                $out = [];
                $seen = [];
                for ($page = 1; $page <= $maxPages; $page++) {
                    $chunk = $this->billTracker->getAssemblies([], ['limit' => $pageSize, 'page' => $page]);
                    $chunk = array_values(is_array($chunk) ? $chunk : []);
                    if ($chunk === []) {
                        break;
                    }
                    $added = 0;
                    foreach ($chunk as $assembly) {
                        if (! is_array($assembly)) {
                            continue;
                        }
                        $key = $this->billTrackerRowStableKey($assembly);
                        if ($key !== null) {
                            if (isset($seen[$key])) {
                                continue;
                            }
                            $seen[$key] = true;
                        }
                        $out[] = $assembly;
                        $added++;
                        if (count($out) >= $maxMatches) {
                            return array_values($out);
                        }
                    }
                    if ($added === 0) {
                        break;
                    }
                    if (count($chunk) < $pageSize) {
                        break;
                    }
                }

                return array_values($out);
            }

            return $this->fetchBillTrackerPaged(
                fn (array $pagination) => $this->billTracker->getAssemblies([], $pagination),
                $pageSize,
                $maxPages
            );
        }

        $matchFn = function ($assembly) use ($query): bool {
            return is_array($assembly) && str_contains(strtolower($assembly['name'] ?? ''), $query);
        };

        if ($maxMatches !== null) {
            $matches = [];
            $seen = [];
            for ($page = 1; $page <= $maxPages; $page++) {
                $chunk = $this->billTracker->getAssemblies([], ['limit' => $pageSize, 'page' => $page]);
                $chunk = array_values(is_array($chunk) ? $chunk : []);
                if ($chunk === []) {
                    break;
                }

                $pageNew = 0;
                foreach ($chunk as $assembly) {
                    if (! is_array($assembly) || ! $matchFn($assembly)) {
                        continue;
                    }
                    $key = $this->billTrackerRowStableKey($assembly);
                    if ($key !== null) {
                        if (isset($seen[$key])) {
                            continue;
                        }
                        $seen[$key] = true;
                    }
                    $matches[] = $assembly;
                    $pageNew++;
                    if (count($matches) >= $maxMatches) {
                        return array_values($matches);
                    }
                }

                if ($pageNew === 0) {
                    break;
                }
                if (count($chunk) < $pageSize) {
                    break;
                }
            }

            return array_values($matches);
        }

        $assemblies = $this->fetchBillTrackerPaged(
            fn (array $pagination) => $this->billTracker->getAssemblies([], $pagination),
            $pageSize,
            $maxPages
        );

        $filtered = $this->dedupeBillTrackerRows(array_values(array_filter($assemblies, $matchFn)));
        if ($filtered === []) {
            $allAssemblies = $this->billTracker->getAssemblies();
            $filtered = $this->dedupeBillTrackerRows(array_values(array_filter($allAssemblies, $matchFn)));

            return array_slice($filtered, 0, 2000);
        }

        return $filtered;
    }

    /**
     * Get latest news from WordPress
     */
    public function latestNews(Request $request): JsonResponse
    {
        $limit = $request->input('limit', 5);
        $news = $this->wordPress->getLatestNews($limit);

        return response()->json([
            'success' => true,
            'data' => $news,
            'count' => count($news),
        ]);
    }

    // ... (keep all your existing search methods)

    /**
     * Search WordPress news (posts)
     */
    private function searchWordPressNews(string $rawQuery)
    {
        if (trim($rawQuery) === '') {
            return [];
        }

        $result = $this->wordPress->search($rawQuery, 'posts', 75);

        return array_values($result['posts'] ?? []);
    }

    /**
     * Search WordPress pages
     */
    private function searchWordPressPages(string $rawQuery)
    {
        if (trim($rawQuery) === '') {
            return [];
        }

        $result = $this->wordPress->search($rawQuery, 'pages', 50);

        return array_values($result['pages'] ?? []);
    }

    /**
     * Calculate relevance score for sorting
     */
    private function calculateRelevance($query, ...$fields)
    {
        $score = 0;
        $query = strtolower($query);

        foreach ($fields as $field) {
            $field = strtolower($field ?? '');
            if (strpos($field, $query) !== false) {
                // Exact match at start gets highest score
                if (strpos($field, $query) === 0) {
                    $score += 10;
                }
                // Word boundary match gets medium score
                elseif (preg_match("/\b".preg_quote($query, '/').'/', $field)) {
                    $score += 5;
                }
                // Any match gets base score
                else {
                    $score += 1;
                }
            }
        }

        return $score;
    }

    /**
     * Check if array contains query string
     */
    private function arrayContains($array, $query)
    {
        if (! is_array($array)) {
            return false;
        }

        foreach ($array as $item) {
            if (str_contains(strtolower($item ?? ''), $query)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Search specifically within member-only resources
     */
    public function memberSearch(Request $request): JsonResponse
    {
        $token = $request->bearerToken();

        if (! $token) {
            return response()->json([
                'status' => false,
                'message' => 'Authentication required to search member resources',
            ], 401);
        }

        $query = strtolower($request->input('q'));

        // Get member resources
        $memberResources = $this->nassService->getMemberResources($token);

        // Filter by query
        $filteredResources = array_filter($memberResources, function ($resource) use ($query) {
            return empty($query) ||
                str_contains(strtolower($resource['title'] ?? ''), $query) ||
                str_contains(strtolower($resource['abstract'] ?? ''), $query) ||
                str_contains(strtolower($resource['authors'] ?? ''), $query);
        });

        // Transform resources (authenticated = true, so files will be included)
        $transformedResources = array_map(function ($resource) use ($token) {
            return $this->transformResource($resource, true, $token);
        }, array_values($filteredResources));

        return response()->json([
            'success' => true,
            'query' => $query,
            'authenticated' => true,
            'results' => $transformedResources,
            'total_count' => count($transformedResources),
        ]);
    }

    /**
     * Transform a resource to include/exclude file based on authentication
     * (Identical to the method in ResourceController)
     */
    private function transformResource($resource, $isAuthenticated, $token = null)
    {
        // Create base resource without file
        $transformed = [
            'id' => $resource['id'] ?? null,
            'title' => $resource['title'] ?? null,
            'slug' => $resource['slug'] ?? null,
            'category_id' => $resource['category_id'] ?? null,
            'authors' => $resource['authors'] ?? null,
            'authors_affiliation' => $resource['authors_affiliation'] ?? null,
            'publisher' => $resource['publisher'] ?? null,
            'date_of_publication' => $resource['date_of_publication'] ?? null,
            'year_of_publication' => $resource['year_of_publication'] ?? null,
            'issn_isbn_doi' => $resource['issn_isbn_doi'] ?? null,
            'edition' => $resource['edition'] ?? null,
            'volume' => $resource['volume'] ?? null,
            'issue' => $resource['issue'] ?? null,
            'abstract' => $resource['abstract'] ?? null,
            'references' => $resource['references'] ?? null,
            'tags' => $resource['tags'] ?? null,
            'pages' => $resource['pages'] ?? null,
            'cover_image' => $resource['cover_image'] ?? null,
            'is_restricted' => $resource['is_restricted'] ?? false,
            'view_count' => $resource['view_count'] ?? 0,
        ];

        // Include file URL only if authenticated AND file exists in the response
        if ($isAuthenticated && isset($resource['file'])) {
            $transformed['file'] = $resource['file'];
        }

        // Add a flag indicating if file is accessible
        $transformed['file_accessible'] = $isAuthenticated && isset($resource['file']);

        // If authenticated but file not in resource, try to fetch it
        if ($isAuthenticated && ! isset($resource['file']) && isset($resource['id']) && $token) {
            // We don't fetch here to avoid N+1 queries, but we could add a flag
            $transformed['file_available'] = false;
            $transformed['can_fetch_file'] = true; // Client can call /file endpoint
        }

        return $transformed;
    }

    /**
     * Get file for a specific resource from search results
     */
    public function getResourceFile(Request $request, $id)
    {
        $token = $request->bearerToken();

        if (! $token) {
            return response()->json([
                'status' => false,
                'message' => 'Authentication required to access files',
            ], 401);
        }

        $fileUrl = $this->nassService->getResourceFile($id, $token);

        if ($fileUrl) {
            return response()->json([
                'status' => true,
                'file_url' => $fileUrl,
            ]);
        }

        return response()->json([
            'status' => false,
            'message' => 'File not available',
        ], 404);
    }
}
